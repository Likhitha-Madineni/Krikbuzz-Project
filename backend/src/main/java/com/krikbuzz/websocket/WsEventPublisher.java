package com.krikbuzz.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.ChatDtos.ChatMessageView;
import com.krikbuzz.dto.MatchDtos.BallEventView;
import com.krikbuzz.dto.MatchDtos.InningsSummaryView;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Publishes real-time events to local WebSocket sessions,
 * and (when REDIS_ENABLED=true for G1 horizontal scaling) also publishes to Redis Pub/Sub
 * so every backend instance broadcasts the event to its connected clients.
 */
@Service
public class WsEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(WsEventPublisher.class);

    private final MatchWebSocketSessionManager sessionManager;
    private final ObjectMapper objectMapper;
    private final boolean redisEnabled;
    private final String channelPrefix;
    private final StringRedisTemplate redisTemplate;

    public WsEventPublisher(
        MatchWebSocketSessionManager sessionManager,
        ObjectMapper objectMapper,
        @Value("${app.redis.enabled:false}") boolean redisEnabled,
        @Value("${app.redis.channel-prefix:krikbuzz:ws:}") String channelPrefix,
        @Autowired(required = false) StringRedisTemplate redisTemplate
    ) {
        this.sessionManager = sessionManager;
        this.objectMapper = objectMapper;
        this.redisEnabled = redisEnabled;
        this.channelPrefix = channelPrefix;
        this.redisTemplate = redisTemplate;
    }

    public void publishBall(BallEventView ballEvent) {
        publish(ballEvent.matchId(), ballEvent, ballEvent.seq());
    }

    public void publishCommentary(String matchId, int seq, String commentary, String source) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "commentary");
        payload.put("matchId", matchId);
        payload.put("seq", seq);
        payload.put("commentary", commentary);
        payload.put("source", source);
        publish(matchId, payload, null);
    }

    public void publishChat(ChatMessageView chatMessage) {
        publish(chatMessage.matchId(), chatMessage, null);
    }

    public void publishInningsSummary(InningsSummaryView summary) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "innings_summary");
        payload.put("matchId", summary.matchId());
        payload.put("summary", summary);
        publish(summary.matchId(), payload, null);
    }

    public void publishMatchReset(String matchId, int loopCount) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "match_reset");
        payload.put("matchId", matchId);
        payload.put("loopCount", loopCount);
        publish(matchId, payload, null);
    }

    private void publish(String matchId, Object payloadObj, Integer ballSeq) {
        try {
            String json = objectMapper.writeValueAsString(payloadObj);
            if (redisEnabled && redisTemplate != null) {
                Map<String, Object> envelope = new LinkedHashMap<>();
                envelope.put("matchId", matchId);
                envelope.put("ballSeq", ballSeq);
                envelope.put("payload", json);
                redisTemplate.convertAndSend(channelPrefix + matchId, objectMapper.writeValueAsString(envelope));
            } else {
                sessionManager.broadcastRaw(matchId, json, ballSeq);
            }
        } catch (Exception ex) {
            log.error("Failed to publish WS event for match {}: {}", matchId, ex.getMessage());
        }
    }
}
