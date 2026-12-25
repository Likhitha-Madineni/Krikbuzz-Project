package com.krikbuzz.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.MatchDtos.BallEventView;
import com.krikbuzz.service.MatchQueryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.List;
import java.util.Map;

@Component
public class MatchWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(MatchWebSocketHandler.class);

    private final MatchWebSocketSessionManager sessionManager;
    private final MatchQueryService matchQueryService;
    private final ObjectMapper objectMapper;

    public MatchWebSocketHandler(
        MatchWebSocketSessionManager sessionManager,
        MatchQueryService matchQueryService,
        ObjectMapper objectMapper
    ) {
        this.sessionManager = sessionManager;
        this.matchQueryService = matchQueryService;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        String matchId = extractQueryParam(session.getUri(), "matchId", "demo");
        int sinceSeq = parseNonNegativeInt(extractQueryParam(session.getUri(), "since", "0"));

        // Step 1: Register in buffering mode BEFORE querying PostgreSQL so live balls aren't lost
        MatchWebSocketSessionManager.ClientState state = sessionManager.registerBuffering(matchId, session, sinceSeq);

        try {
            // Step 2: Query all persisted missed balls strictly after sinceSeq in ascending order
            List<BallEventView> missedBalls = matchQueryService.getBallsSince(matchId, sinceSeq);

            // Step 3: Replay missed balls in order, flush buffered live events, then go LIVE
            sessionManager.sendReplayAndGoLive(state, missedBalls);

            log.debug("WS connected: session={} match={} since={} replayed={}",
                session.getId(), matchId, sinceSeq, missedBalls.size());
        } catch (Exception ex) {
            log.warn("Error initializing WS connection {}: {}", session.getId(), ex.getMessage());
            // Ensure session leaves buffering mode or closes cleanly
            sessionManager.unregister(session);
            try {
                session.close(CloseStatus.SERVER_ERROR);
            } catch (Exception ignored) {}
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String payload = message.getPayload();
        if (payload != null && payload.contains("ping")) {
            sessionManager.sendTo(session, objectMapper.writeValueAsString(Map.of("type", "pong")));
        }
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        log.debug("WS transport error session={}: {}", session.getId(), exception.getMessage());
        sessionManager.unregister(session);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessionManager.unregister(session);
        log.debug("WS disconnected: session={} status={}", session.getId(), status);
    }

    private String extractQueryParam(URI uri, String key, String defaultValue) {
        if (uri == null) return defaultValue;
        String value = UriComponentsBuilder.fromUri(uri).build().getQueryParams().getFirst(key);
        return (value == null || value.isBlank()) ? defaultValue : value.trim();
    }

    private int parseNonNegativeInt(String raw) {
        try {
            return Math.max(0, Integer.parseInt(raw));
        } catch (NumberFormatException ex) {
            return 0;
        }
    }
}
