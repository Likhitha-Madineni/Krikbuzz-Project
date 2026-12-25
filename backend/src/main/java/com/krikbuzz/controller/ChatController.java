package com.krikbuzz.controller;

import com.krikbuzz.dto.ChatDtos.ChatListResponse;
import com.krikbuzz.dto.ChatDtos.ChatMessageView;
import com.krikbuzz.dto.ChatDtos.SendChatRequest;
import com.krikbuzz.security.CustomUserDetailsService.AuthenticatedUser;
import com.krikbuzz.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches/{id}/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping
    public ChatListResponse getMessages(
        @PathVariable String id,
        @RequestParam(defaultValue = "50") int limit
    ) {
        return chatService.getRecentMessages(id, limit);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChatMessageView sendMessage(
        @PathVariable String id,
        @AuthenticationPrincipal AuthenticatedUser user,
        @Valid @RequestBody SendChatRequest request
    ) {
        return chatService.sendMessage(id, user.getId(), request.text());
    }
}
