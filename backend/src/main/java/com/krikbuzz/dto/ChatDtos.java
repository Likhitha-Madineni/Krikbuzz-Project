package com.krikbuzz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public class ChatDtos {

    public record SendChatRequest(
        @NotBlank(message = "Message text is required")
        @Size(max = 500, message = "Message must be at most 500 characters")
        String text
    ) {}

    public record ChatMessageView(
        String type,
        Long id,
        String matchId,
        Long userId,
        String userName,
        String userRole,
        String text,
        String moderatedStatus,
        String moderationSource,
        Instant createdAt
    ) {}

    public record ChatListResponse(
        String matchId,
        List<ChatMessageView> messages
    ) {}
}
