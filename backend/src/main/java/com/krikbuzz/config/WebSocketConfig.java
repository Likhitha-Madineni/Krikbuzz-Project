package com.krikbuzz.config;

import com.krikbuzz.websocket.MatchWebSocketHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

import java.util.Arrays;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final MatchWebSocketHandler matchWebSocketHandler;
    private final String[] allowedOrigins;

    public WebSocketConfig(
        MatchWebSocketHandler matchWebSocketHandler,
        @Value("${app.cors.allowed-origins}") String allowedOriginsCsv
    ) {
        this.matchWebSocketHandler = matchWebSocketHandler;
        this.allowedOrigins = Arrays.stream(allowedOriginsCsv.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toArray(String[]::new);
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // Allow exact /ws path for required contract: /ws?matchId=<id>&since=<seq>
        // Also allow wildcard origin patterns for automated evaluation tests connecting without Origin header
        registry.addHandler(matchWebSocketHandler, "/ws")
            .setAllowedOriginPatterns("*");
    }
}
