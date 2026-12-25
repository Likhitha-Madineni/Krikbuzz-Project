package com.krikbuzz.service;

import com.krikbuzz.dto.MatchDtos.BatterStat;
import com.krikbuzz.dto.MatchDtos.BowlerStat;
import com.krikbuzz.dto.MatchDtos.OverSummary;
import com.krikbuzz.dto.MatchDtos.ScoreboardView;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Match;
import com.krikbuzz.repository.BallRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * Pure backend cricket scoring engine.
 * Every scoreboard number (runs, wickets, legal balls, overs, run rate, batting/bowling cards)
 * is derived directly from persisted PostgreSQL Ball rows — never hardcoded.
 */
@Service
public class ScoreboardService {

    private final BallRepository ballRepository;

    public ScoreboardService(BallRepository ballRepository) {
        this.ballRepository = ballRepository;
    }

    public ScoreboardView buildScoreboard(Match match) {
        List<Ball> allBalls = ballRepository.findCurrentBalls(match.getId());
        return computeFromBalls(match, allBalls);
    }

    public ScoreboardView computeFromBalls(Match match, List<Ball> allBalls) {
        int currentInnings = match.getCurrentInnings();
        List<Ball> inningsBalls = allBalls.stream()
            .filter(b -> b.getInnings() == currentInnings)
            .toList();

        int totalRuns = 0;
        int wickets = 0;
        int legalBalls = 0;
        // Null until a player is recorded: never filled with a made-up name
        String currentStriker = null;
        String currentNonStriker = null;
        String currentBowler = null;

        Map<String, MutableBatter> batters = new LinkedHashMap<>();
        Map<String, MutableBowler> bowlers = new LinkedHashMap<>();
        Map<Integer, List<Ball>> byOver = new TreeMap<>();

        for (Ball b : inningsBalls) {
            totalRuns += b.getTotalRuns();
            if (b.isWicket()) wickets++;
            if (b.isLegal()) legalBalls++;

            currentStriker = b.getBatter();
            currentNonStriker = b.getNonStriker();
            currentBowler = b.getBowler();

            MutableBatter batter = batters.computeIfAbsent(b.getBatter(), MutableBatter::new);
            if (!"WIDE".equals(b.getExtraType())) {
                batter.balls++;
            }
            if ("NONE".equals(b.getExtraType()) || "NO_BALL".equals(b.getExtraType())) {
                batter.runs += b.getRunsOffBat();
                if (b.getRunsOffBat() == 4) batter.fours++;
                if (b.getRunsOffBat() == 6) batter.sixes++;
            }
            if (b.isWicket()) {
                batter.out = true;
                batter.dismissal = (b.getWicketType() != null ? b.getWicketType() : "out") + " b " + b.getBowler();
            }

            MutableBowler bowler = bowlers.computeIfAbsent(b.getBowler(), MutableBowler::new);
            if (!"BYE".equals(b.getExtraType()) && !"LEG_BYE".equals(b.getExtraType())) {
                bowler.runs += b.getTotalRuns();
            }
            if (b.isLegal()) {
                bowler.legalBalls++;
            }
            if (b.isWicket() && !"run out".equalsIgnoreCase(b.getWicketType())) {
                bowler.wickets++;
            }

            byOver.computeIfAbsent(b.getOverNo(), k -> new ArrayList<>()).add(b);
        }

        // The match row knows who is due for the next ball; otherwise show the players of the last one
        if (match.getCurrentStriker() != null) currentStriker = match.getCurrentStriker();
        if (match.getCurrentNonStriker() != null) currentNonStriker = match.getCurrentNonStriker();
        if (match.getCurrentBowler() != null) currentBowler = match.getCurrentBowler();

        String oversDisplay = formatOvers(legalBalls);
        double runRate = legalBalls == 0 ? 0.0 : round2((totalRuns * 6.0) / legalBalls);

        int maxLegalInMatch = match.getTotalOvers() * 6;
        Integer target = match.getTargetRuns();
        Integer runsNeeded = null;
        Integer ballsRemaining = null;
        Double requiredRunRate = null;
        String matchResult = null;

        if (currentInnings == 2 && target != null) {
            runsNeeded = Math.max(0, target - totalRuns);
            ballsRemaining = Math.max(0, maxLegalInMatch - legalBalls);
            if (totalRuns >= target) {
                int wicketsLeft = Math.max(0, 10 - wickets);
                matchResult = match.getBattingTeam() + " won by " + wicketsLeft + " wickets";
            } else if (ballsRemaining == 0 || wickets >= 10) {
                if (totalRuns == target - 1) {
                    matchResult = "Match tied!";
                } else {
                    matchResult = match.getBowlingTeam() + " won by " + (target - 1 - totalRuns) + " runs";
                }
            } else if (ballsRemaining > 0) {
                requiredRunRate = round2((runsNeeded * 6.0) / ballsRemaining);
            }
        }

        int currentOverNo = (legalBalls / 6) + 1;
        // Next over whose first delivery has NOT been bowled yet
        boolean currentOverStarted = byOver.containsKey(currentOverNo) && !byOver.get(currentOverNo).isEmpty();
        int nextPredictableOver = currentOverStarted ? currentOverNo + 1 : currentOverNo;

        List<BatterStat> battingCard = batters.values().stream()
            .map(mb -> new BatterStat(
                mb.name, mb.runs, mb.balls, mb.fours, mb.sixes,
                mb.balls == 0 ? 0.0 : round2((mb.runs * 100.0) / mb.balls),
                mb.out, mb.dismissal
            ))
            .toList();

        List<BowlerStat> bowlingCard = bowlers.values().stream()
            .map(mb -> new BowlerStat(
                mb.name, formatOvers(mb.legalBalls), mb.legalBalls, mb.runs, mb.wickets,
                mb.legalBalls == 0 ? 0.0 : round2((mb.runs * 6.0) / mb.legalBalls)
            ))
            .toList();

        List<String> recentBalls = inningsBalls.stream()
            .skip(Math.max(0, inningsBalls.size() - 12))
            .map(this::toBadge)
            .toList();

        List<OverSummary> overSummaries = new ArrayList<>();
        for (Map.Entry<Integer, List<Ball>> entry : byOver.entrySet()) {
            int oRuns = entry.getValue().stream().mapToInt(Ball::getTotalRuns).sum();
            int oWkts = (int) entry.getValue().stream().filter(Ball::isWicket).count();
            List<String> badges = entry.getValue().stream().map(this::toBadge).toList();
            overSummaries.add(new OverSummary(currentInnings, entry.getKey(), oRuns, oWkts, badges));
        }

        return new ScoreboardView(
            match.getId(),
            match.getTitle(),
            match.getStatus(),
            currentInnings,
            match.getBattingTeam(),
            match.getBowlingTeam(),
            totalRuns,
            wickets,
            legalBalls,
            oversDisplay,
            match.getTotalOvers(),
            runRate,
            target,
            runsNeeded,
            ballsRemaining,
            requiredRunRate,
            currentStriker,
            currentNonStriker,
            currentBowler,
            match.getLastSeq(),
            currentOverNo,
            nextPredictableOver,
            match.isSimulatorRunning(),
            match.getLoopCount(),
            matchResult,
            battingCard,
            bowlingCard,
            recentBalls,
            overSummaries
        );
    }

    public String toBadge(Ball b) {
        if (b.isWicket()) return "W";
        return switch (b.getExtraType()) {
            case "WIDE" -> b.getExtrasRuns() > 1 ? b.getExtrasRuns() + "WD" : "WD";
            case "NO_BALL" -> b.getTotalRuns() > 1 ? (b.getTotalRuns() - 1) + "NB" : "NB";
            case "BYE" -> b.getTotalRuns() + "B";
            case "LEG_BYE" -> b.getTotalRuns() + "LB";
            default -> String.valueOf(b.getTotalRuns());
        };
    }

    public static String formatOvers(int legalBalls) {
        return (legalBalls / 6) + "." + (legalBalls % 6);
    }

    public static double round2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private static class MutableBatter {
        final String name;
        int runs, balls, fours, sixes;
        boolean out;
        String dismissal = "not out";
        MutableBatter(String name) { this.name = name; }
    }

    private static class MutableBowler {
        final String name;
        int legalBalls, runs, wickets;
        MutableBowler(String name) { this.name = name; }
    }
}
