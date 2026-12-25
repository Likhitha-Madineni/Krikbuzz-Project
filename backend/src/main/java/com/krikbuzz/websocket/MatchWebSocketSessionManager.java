package com.krikbuzz.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.MatchDtos.BallEventView;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.locks.ReentrantLock;

/**
 * Thread-safe WebSocket session manager with gap-free, duplicate-free replay.
 *
 * Replay algorithm (prevents race condition between DB replay query and live broadcasts):
 * 1. Client connects with ?matchId=demo&since=N.
 * 2. Session is registered in BUFFERING mode; any live ball broadcast during step 3
 *    is appended to the session's bounded buffer instead of being sent immediately.
 * 3. Missed balls (seq > N) are queried from PostgreSQL in ascending seq order and sent.
 * 4. Buffered live balls with seq > lastSentSeq are drained in order and sent.
 * 5. Session switches to LIVE mode; future broadcasts check seq > lastSentSeq.
 */
@Component
public class MatchWebSocketSessionManager {

    private static final Logger log = LoggerFactory.getLogger(MatchWebSocketSessionManager.class);
    private static final int MAX_BUFFER_SIZE = 500;

    private final ObjectMapper objectMapper;
    // One thread per viewer that currently has frames to write, reused when idle
    private final ExecutorService senders = Executors.newCachedThreadPool(runnable -> {
        Thread thread = new Thread(runnable, "ws-sender");
        thread.setDaemon(true);
        return thread;
    });
    private final ConcurrentHashMap<String, Set<ClientState>> rooms = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, ClientState> sessionsById = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> lastJoinAt = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> lastReadAt = new ConcurrentHashMap<>();

    public MatchWebSocketSessionManager(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public ClientState registerBuffering(String matchId, WebSocketSession session, int sinceSeq) {
        ClientState state = new ClientState(matchId, session, sinceSeq);
        sessionsById.put(session.getId(), state);
        lastJoinAt.put(matchId, System.currentTimeMillis());
        rooms.computeIfAbsent(matchId, k -> ConcurrentHashMap.newKeySet()).add(state);
        return state;
    }

    public void unregister(WebSocketSession session) {
        ClientState state = sessionsById.remove(session.getId());
        if (state != null) {
            Set<ClientState> room = rooms.get(state.matchId);
            if (room != null) {
                room.remove(state);
                if (room.isEmpty()) {
                    rooms.remove(state.matchId, room);
                }
            }
        }
    }

    public void sendReplayAndGoLive(ClientState state, List<BallEventView> missedBalls) {
        // Holding the viewer's lock makes the replay, buffer flush and switch to LIVE atomic
        state.lock.lock();
        try {
            for (BallEventView ball : missedBalls) {
                if (ball.seq() > state.lastSentSeq) {
                    sendJsonLocked(state, objectMapper.writeValueAsString(ball));
                    state.lastSentSeq = ball.seq();
                }
            }

            // Drain any live ball messages that arrived while we queried PostgreSQL
            while (!state.buffer.isEmpty()) {
                BufferedFrame frame = state.buffer.pollFirst();
                if (frame.seq == null || frame.seq > state.lastSentSeq) {
                    sendJsonLocked(state, frame.payload);
                    if (frame.seq != null) {
                        state.lastSentSeq = frame.seq;
                    }
                }
            }

            state.buffering = false;
        } catch (Exception ex) {
            log.warn("Failed during WebSocket replay for session {}: {}", state.session.getId(), ex.getMessage());
        } finally {
            state.lock.unlock();
        }
    }

    public void broadcastRaw(String matchId, String jsonPayload, Integer ballSeq) {
        Set<ClientState> room = rooms.get(matchId);
        if (room == null || room.isEmpty()) {
            return;
        }

        for (ClientState state : room) {
            if (!state.session.isOpen()) {
                unregister(state.session);
                continue;
            }

            state.lock.lock();
            try {
                if (state.buffering) {
                    if (state.buffer.size() < MAX_BUFFER_SIZE) {
                        state.buffer.addLast(new BufferedFrame(ballSeq, jsonPayload));
                    }
                } else {
                    if (ballSeq != null && ballSeq <= state.lastSentSeq) {
                        continue;
                    }
                    sendJsonLocked(state, jsonPayload);
                    if (ballSeq != null) {
                        state.lastSentSeq = ballSeq;
                    }
                }
            } finally {
                state.lock.unlock();
            }
        }
    }

    public int getActiveClientCount(String matchId) {
        Set<ClientState> room = rooms.get(matchId);
        return room == null ? 0 : room.size();
    }

    /** Records that someone read this match over REST. */
    public void markRead(String matchId) {
        lastReadAt.put(matchId, System.currentTimeMillis());
    }

    /** True if a viewer opened the match within the given time. */
    public boolean hasRecentViewer(String matchId, long withinMs) {
        return System.currentTimeMillis() - lastJoinAt.getOrDefault(matchId, 0L) < withinMs;
    }

    /** True while the match has WebSocket viewers or was read over REST in the last 30 seconds. */
    public boolean isWatched(String matchId) {
        return getActiveClientCount(matchId) > 0
            || System.currentTimeMillis() - lastReadAt.getOrDefault(matchId, 0L) < 30_000L;
    }

    public int getTotalClientCount() {
        return sessionsById.size();
    }

    /** Replies to one viewer through the same queue, so it cannot collide with a broadcast. */
    public void sendTo(WebSocketSession session, String json) {
        ClientState state = sessionsById.get(session.getId());
        if (state == null) {
            return;
        }
        state.lock.lock();
        try {
            sendJsonLocked(state, json);
        } finally {
            state.lock.unlock();
        }
    }

    /**
     * Queues a frame; the caller must hold the viewer's lock, which keeps frames in order.
     * The network write happens on a sender thread, so a slow or frozen viewer never delays
     * the simulator or anyone else.
     */
    private void sendJsonLocked(ClientState state, String json) {
        if (!state.session.isOpen()) {
            return;
        }
        if (state.outbound.size() >= MAX_BUFFER_SIZE) {
            // Too far behind: drop the connection, the client resumes from its last seq
            state.outbound.clear();
            unregister(state.session);
            senders.execute(() -> closeQuietly(state.session));
            return;
        }
        state.outbound.addLast(json);
        if (!state.sending) {
            state.sending = true;
            senders.execute(() -> drain(state));
        }
    }

    private void drain(ClientState state) {
        while (true) {
            String json;
            state.lock.lock();
            try {
                json = state.outbound.pollFirst();
                if (json == null) {
                    state.sending = false;
                    return;
                }
            } finally {
                state.lock.unlock();
            }
            try {
                state.session.sendMessage(new TextMessage(json));
            } catch (IOException | IllegalStateException ex) {
                log.debug("Closing broken WebSocket session {}: {}", state.session.getId(), ex.getMessage());
                unregister(state.session);
                closeQuietly(state.session);
                return;
            }
        }
    }

    private void closeQuietly(WebSocketSession session) {
        try {
            session.close(CloseStatus.SESSION_NOT_RELIABLE);
        } catch (IOException | IllegalStateException ignored) {
            // Already closed
        }
    }

    @PreDestroy
    void shutdown() {
        senders.shutdownNow();
    }

    private record BufferedFrame(Integer seq, String payload) {}

    public static class ClientState {
        final String matchId;
        final WebSocketSession session;
        final ReentrantLock lock = new ReentrantLock();
        final Deque<BufferedFrame> buffer = new ArrayDeque<>();
        final Deque<String> outbound = new ArrayDeque<>();
        boolean sending;
        boolean buffering = true;
        int lastSentSeq;

        ClientState(String matchId, WebSocketSession session, int sinceSeq) {
            this.matchId = matchId;
            this.session = session;
            this.lastSentSeq = sinceSeq;
        }
    }
}
