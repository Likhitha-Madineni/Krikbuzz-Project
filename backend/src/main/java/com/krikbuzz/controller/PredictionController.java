package com.krikbuzz.controller;

import com.krikbuzz.dto.PredictionDtos.CreatePredictionRequest;
import com.krikbuzz.dto.PredictionDtos.LeaderboardResponse;
import com.krikbuzz.dto.PredictionDtos.PredictionView;
import com.krikbuzz.security.CustomUserDetailsService.AuthenticatedUser;
import com.krikbuzz.service.PredictionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/matches/{id}")
public class PredictionController {

    private final PredictionService predictionService;

    public PredictionController(PredictionService predictionService) {
        this.predictionService = predictionService;
    }

    @PostMapping("/predictions")
    @ResponseStatus(HttpStatus.CREATED)
    public PredictionView createPrediction(
        @PathVariable String id,
        @AuthenticationPrincipal AuthenticatedUser user,
        @Valid @RequestBody CreatePredictionRequest request
    ) {
        return predictionService.submitPrediction(id, user.getId(), request);
    }

    @GetMapping("/predictions/mine")
    public Map<String, Object> myPredictions(
        @PathVariable String id,
        @AuthenticationPrincipal AuthenticatedUser user
    ) {
        if (user == null) {
            return Map.of("matchId", id, "predictions", List.of());
        }
        List<PredictionView> mine = predictionService.getUserPredictions(id, user.getId());
        return Map.of("matchId", id, "predictions", mine);
    }

    @GetMapping("/leaderboard")
    public LeaderboardResponse getLeaderboard(@PathVariable String id) {
        return predictionService.getLeaderboard(id);
    }
}
