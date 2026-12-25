package com.krikbuzz.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.websocket.MatchWebSocketSessionManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.listener.PatternTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;

import java.nio.charset.StandardCharsets;

/**
 * Optional G1 configuration: enables Redis Pub/Sub fan-out across multiple backend instances.
 * Activate by setting REDIS_ENABLED=true and providing REDIS_HOST / REDIS_PORT.
 */
@Configuration
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "true")
public class RedisConfig {

    private static final Logger log = LoggerFactory.getLogger(RedisConfig.class);

    @Bean
    public RedisConnectionFactory redisConnectionFactory(
        @Value("${spring.data.redis.host:localhost}") String host,
        @Value("${spring.data.redis.port:6379}") int port,
        @Value("${spring.data.redis.password:}") String password
    ) {
        RedisStandaloneConfiguration config = new RedisStandaloneConfiguration(host, port);
        if (password != null && !password.isBlank()) {
            config.setPassword(password);
        }
        return new LettuceConnectionFactory(config);
    }

    @Bean
    public StringRedisTemplate stringRedisTemplate(RedisConnectionFactory factory) {
        return new StringRedisTemplate(factory);
    }

    @Bean
    public RedisMessageListenerContainer redisListenerContainer(
        RedisConnectionFactory factory,
        MatchWebSocketSessionManager sessionManager,
        ObjectMapper objectMapper,
        @Value("${app.redis.channel-prefix:krikbuzz:ws:}") String channelPrefix
    ) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(factory);
        container.addMessageListener((message, pattern) -> {
            try {
                String raw = new String(message.getBody(), StandardCharsets.UTF_8);
                JsonNode node = objectMapper.readTree(raw);
                String matchId = node.get("matchId").asText();
                Integer ballSeq = node.hasNonNull("ballSeq") ? node.get("ballSeq").asInt() : null;
                String payload = node.get("payload").asText();
                sessionManager.broadcastRaw(matchId, payload, ballSeq);
            } catch (Exception ex) {
                log.warn("Failed to process Redis WS message: {}", ex.getMessage());
            }
        }, new PatternTopic(channelPrefix + "*"));
        log.info("Redis Pub/Sub WebSocket bridge enabled on pattern {}*", channelPrefix);
        return container;
    }
}
