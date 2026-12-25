package com.krikbuzz.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.Instant;
import java.util.List;

public class PredictionDtos {

    public record CreatePredictionRequest(
        @NotNull(message = "Innings is required")
        @Min(value = 1, message = "Innings must be 1 or 2")
        Integer innings,

        @NotNull(message = "Over number is required")
        @Min(value = 1, message = "Over must be >= 1")
        Integer over,

        @NotBlank(message = "Bucket is required")
        @Pattern(regexp = "^(0-5|6-10|11\\+)$", message = "Bucket must be one of: 0-5, 6-10, 11+")
        String bucket
    ) {}

    public record PredictionView(
        Long id,
        String matchId,
        Long userId,
        String userName,
        int innings,
        int over,
        String bucket,
        Integer actualRuns,
        Integer pointsAwarded,
        String status,
        Instant createdAt,
        Instant scoredAt,
        int loopNo
    ) {}

    public record LeaderboardEntry(
        int rank,
        Long userId,
        String userName,
        int totalPoints,
        int exactHits,
        int adjacentHits,
        int totalPredictions
    ) {}

    public record LeaderboardResponse(
        String matchId,
        List<LeaderboardEntry> leaderboard
    ) {}
}
