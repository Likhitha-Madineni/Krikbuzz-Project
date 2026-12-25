package com.krikbuzz.dto;

import java.time.Instant;
import java.util.List;

public class MatchDtos {

    public record BatterStat(
        String name,
        int runs,
        int balls,
        int fours,
        int sixes,
        double strikeRate,
        boolean out,
        String dismissal
    ) {}

    public record BowlerStat(
        String name,
        String overs,
        int legalBalls,
        int runs,
        int wickets,
        double economy
    ) {}

    public record OverSummary(
        int innings,
        int overNo,
        int runs,
        int wickets,
        List<String> badges
    ) {}

    public record ScoreboardView(
        String matchId,
        String title,
        String status,
        int currentInnings,
        String battingTeam,
        String bowlingTeam,
        int totalRuns,
        int wickets,
        int legalBalls,
        String overs,
        int totalOvers,
        double runRate,
        Integer targetRuns,
        Integer runsNeeded,
        Integer ballsRemaining,
        Double requiredRunRate,
        String currentStriker,
        String currentNonStriker,
        String currentBowler,
        int lastSeq,
        int currentOverNo,
        int nextPredictableOver,
        boolean simulatorRunning,
        int loopCount,
        String matchResult,
        List<BatterStat> battingCard,
        List<BowlerStat> bowlingCard,
        List<String> recentBalls,
        List<OverSummary> overSummaries
    ) {}

    public record MatchSummary(
        String id,
        String title,
        String teamA,
        String teamB,
        String teamAShort,
        String teamBShort,
        String venue,
        String format,
        int totalOvers,
        String status,
        int currentInnings,
        String battingTeam,
        String bowlingTeam,
        int totalRuns,
        int wickets,
        String overs,
        double runRate,
        Integer targetRuns,
        int lastSeq,
        boolean simulatorRunning
    ) {}

    public record BallEventView(
        String type,
        Long id,
        String matchId,
        int seq,
        int innings,
        int overNo,
        int ballInOver,
        String overNotation,
        int runsOffBat,
        int extrasRuns,
        int totalRuns,
        String extraType,
        boolean isLegal,
        boolean isWicket,
        String wicketType,
        String batter,
        String nonStriker,
        String bowler,
        String eventSummary,
        String commentary,
        String commentarySource,
        ScoreboardView scoreboard,
        Instant createdAt
    ) {}

    public record InningsSummaryView(
        String matchId,
        int innings,
        String battingTeam,
        int totalRuns,
        int wickets,
        String oversDisplay,
        String summaryText,
        List<String> highlights,
        String source,
        Instant createdAt
    ) {}
}
