package com.krikbuzz.controller;

import com.krikbuzz.ai.AskMatchAiService;
import com.krikbuzz.dto.AskDtos.AskRequest;
import com.krikbuzz.dto.AskDtos.AskResponse;
import com.krikbuzz.entity.Match;
import com.krikbuzz.service.MatchQueryService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches/{id}")
public class AskController {

    private final MatchQueryService matchQueryService;
    private final AskMatchAiService askMatchAiService;

    public AskController(MatchQueryService matchQueryService, AskMatchAiService askMatchAiService) {
        this.matchQueryService = matchQueryService;
        this.askMatchAiService = askMatchAiService;
    }

    @PostMapping("/ask")
    public AskResponse ask(
        @PathVariable String id,
        @Valid @RequestBody AskRequest request
    ) {
        Match match = matchQueryService.getMatchOrThrow(id);
        return askMatchAiService.answer(match, request.question(), request.history());
    }
}
