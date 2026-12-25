package com.krikbuzz.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;

public class AskDtos {

    public record AskRequest(
        @NotBlank(message = "Question is required")
        @Size(max = 300, message = "Question must be at most 300 characters")
        String question,

        // Optional earlier turns, oldest first, so follow-up questions make sense
        @Size(max = 10, message = "At most 10 earlier messages can be sent")
        List<@Valid AskTurn> history
    ) {}

    public record AskTurn(
        @Pattern(regexp = "user|ai", message = "Role must be user or ai")
        String role,

        @NotBlank(message = "Message text is required")
        @Size(max = 1000, message = "Message text must be at most 1000 characters")
        String text
    ) {}

    public record AskResponse(
        String answer,
        String source,
        boolean grounded,
        boolean refused,
        Map<String, Object> facts
    ) {}
}
