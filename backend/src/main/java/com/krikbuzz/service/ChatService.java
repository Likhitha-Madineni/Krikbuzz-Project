package com.krikbuzz.service;

import com.krikbuzz.ai.AiModerationService;
import com.krikbuzz.ai.AiModerationService.ModerationResult;
import com.krikbuzz.dto.ChatDtos.ChatListResponse;
import com.krikbuzz.dto.ChatDtos.ChatMessageView;
import com.krikbuzz.entity.ChatMessage;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.ChatMessageRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.UserRepository;
import com.krikbuzz.websocket.WsEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class ChatService {

    private final ChatMessageRepository chatRepository;
    private final MatchRepository matchRepository;
    private final UserRepository userRepository;
    private final RateLimitService rateLimitService;
    private final AiModerationService moderationService;
    private final WsEventPublisher wsEventPublisher;

    public ChatService(
        ChatMessageRepository chatRepository,
        MatchRepository matchRepository,
        UserRepository userRepository,
        RateLimitService rateLimitService,
        AiModerationService moderationService,
        WsEventPublisher wsEventPublisher
    ) {
        this.chatRepository = chatRepository;
        this.matchRepository = matchRepository;
        this.userRepository = userRepository;
        this.rateLimitService = rateLimitService;
        this.moderationService = moderationService;
        this.wsEventPublisher = wsEventPublisher;
    }

    // Not transactional: AI moderation can take seconds and must not hold a database connection.
    // The save commits on its own, before the message is broadcast.
    public ChatMessageView sendMessage(String matchId, Long userId, String rawText) {
        if (!matchRepository.existsById(matchId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId);
        }

        // Enforce rate limit: max 5 messages per user in 10 seconds
        String rateKey = "chat:" + userId;
        if (!rateLimitService.allow(rateKey)) {
            throw new ApiException(
                HttpStatus.TOO_MANY_REQUESTS,
                "RATE_LIMITED",
                "Rate limit exceeded: maximum 5 chat messages per 10 seconds"
            );
        }

        String text = rawText.trim();

        // AI moderation check — blocked messages return HTTP 422 and are NEVER persisted or broadcast
        long startedAt = System.currentTimeMillis();
        ModerationResult moderation = moderationService.evaluate(text);
        rateLimitService.excludeWait(rateKey, System.currentTimeMillis() - startedAt);
        if (!moderation.allowed()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "MODERATION_BLOCKED", moderation.reason());
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "USER_NOT_FOUND", "User not found"));

        ChatMessage saved = chatRepository.save(new ChatMessage(matchId, user, text, moderation.source()));
        ChatMessageView view = toView(saved);

        // Broadcast approved message in real time
        wsEventPublisher.publishChat(view);
        return view;
    }

    @Transactional(readOnly = true)
    public ChatListResponse getRecentMessages(String matchId, int limit) {
        if (!matchRepository.existsById(matchId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId);
        }
        int safeLimit = Math.min(Math.max(limit, 1), 100);
        List<ChatMessage> desc = chatRepository.findRecentByMatchId(matchId, PageRequest.of(0, safeLimit));
        List<ChatMessageView> views = new ArrayList<>(desc.stream().map(this::toView).toList());
        Collections.reverse(views); // oldest first for chat UI
        return new ChatListResponse(matchId, views);
    }

    private ChatMessageView toView(ChatMessage c) {
        return new ChatMessageView(
            "chat",
            c.getId(),
            c.getMatchId(),
            c.getUser().getId(),
            c.getUser().getName(),
            c.getUser().getRole().label(),
            c.getText(),
            c.getModeratedStatus(),
            c.getModerationSource(),
            c.getCreatedAt()
        );
    }
}
