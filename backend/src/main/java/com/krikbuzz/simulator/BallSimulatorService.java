package com.krikbuzz.simulator;

import com.krikbuzz.ai.AiCommentaryService;
import com.krikbuzz.dto.MatchDtos.BallEventView;
import com.krikbuzz.dto.MatchDtos.ScoreboardView;
import com.krikbuzz.dto.SimulateDtos.SimulateRequest;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.AiCommentaryRepository;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsSummaryRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.PredictionRepository;
import com.krikbuzz.service.InningsSummaryService;
import com.krikbuzz.service.PredictionService;
import com.krikbuzz.service.ScoreboardService;
import com.krikbuzz.websocket.WsEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;
import java.util.Random;

/**
 * Realistic cricket ball simulator (M2).
 * - Automatically drives match "demo" every ~2.2 seconds, looping indefinitely.
 * - Supports runs (0,1,2,3,4,6), wickets, wides, no-balls, byes, and leg-byes.
 * - Strictly persists Ball to PostgreSQL FIRST, then broadcasts via WebSocket AFTER commit,
 *   then triggers async AI commentary so AI latency NEVER blocks live delivery.
 * - Exposes ADMIN-only manual controls (step, start, pause, reset).
 */
@Service
public class BallSimulatorService {

    private static final Logger log = LoggerFactory.getLogger(BallSimulatorService.class);

    private static final List<String> WICKET_TYPES = List.of("caught", "bowled", "lbw", "caught behind");

    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;
    private final AiCommentaryRepository commentaryRepository;
    private final InningsSummaryRepository summaryRepository;
    private final PredictionRepository predictionRepository;
    private final ScoreboardService scoreboardService;
    private final PredictionService predictionService;
    private final InningsSummaryService summaryService;
    private final AiCommentaryService aiCommentaryService;
    private final WsEventPublisher wsEventPublisher;
    private final TransactionTemplate transactionTemplate;

    private final boolean simulatorEnabled;
    private final String demoMatchId;
    private final long autoResumeSeconds;
    private final Random random = new Random();

    public BallSimulatorService(
        MatchRepository matchRepository,
        BallRepository ballRepository,
        AiCommentaryRepository commentaryRepository,
        InningsSummaryRepository summaryRepository,
        PredictionRepository predictionRepository,
        ScoreboardService scoreboardService,
        PredictionService predictionService,
        InningsSummaryService summaryService,
        AiCommentaryService aiCommentaryService,
        WsEventPublisher wsEventPublisher,
        TransactionTemplate transactionTemplate,
        @Value("${app.simulator.enabled:true}") boolean simulatorEnabled,
        @Value("${app.simulator.demo-match-id:demo}") String demoMatchId,
        @Value("${app.simulator.auto-resume-seconds:120}") long autoResumeSeconds
    ) {
        this.matchRepository = matchRepository;
        this.ballRepository = ballRepository;
        this.commentaryRepository = commentaryRepository;
        this.summaryRepository = summaryRepository;
        this.predictionRepository = predictionRepository;
        this.scoreboardService = scoreboardService;
        this.predictionService = predictionService;
        this.summaryService = summaryService;
        this.aiCommentaryService = aiCommentaryService;
        this.wsEventPublisher = wsEventPublisher;
        this.transactionTemplate = transactionTemplate;
        this.simulatorEnabled = simulatorEnabled;
        this.demoMatchId = demoMatchId;
        this.autoResumeSeconds = autoResumeSeconds;
    }

    @Scheduled(fixedDelayString = "${app.simulator.interval-ms:2200}", initialDelay = 3500)
    public void scheduledTick() {
        if (!simulatorEnabled) {
            return;
        }
        resumeForgottenDemo();

        // One transaction per match, so a problem in one never stops the others
        for (Match match : matchRepository.findBySimulatorRunningTrue()) {
            try {
                transactionTemplate.executeWithoutResult(tx -> simulateNextBall(match.getId(), null));
            } catch (Exception ex) {
                log.warn("Simulator tick error on match {}: {}", match.getId(), ex.getMessage());
            }
        }
    }

    /** The demo match must always be live, so a pause by any admin ends by itself. */
    private void resumeForgottenDemo() {
        matchRepository.findById(demoMatchId)
            .filter(m -> !m.isSimulatorRunning())
            .filter(m -> m.getUpdatedAt().isBefore(Instant.now().minusSeconds(autoResumeSeconds)))
            .ifPresent(m -> transactionTemplate.executeWithoutResult(tx -> toggleSimulator(demoMatchId, true)));
    }

    @Transactional
    public Object handleAdminAction(String matchId, SimulateRequest request) {
        String action = (request != null && request.action() != null)
            ? request.action().trim().toLowerCase()
            : "step";

        return switch (action) {
            case "start" -> toggleSimulator(matchId, true);
            case "pause", "stop" -> toggleSimulator(matchId, false);
            case "reset" -> resetMatch(matchId);
            default -> simulateNextBall(matchId, request);
        };
    }

    @Transactional
    public ScoreboardView toggleSimulator(String matchId, boolean running) {
        Match match = matchRepository.findByIdForUpdate(matchId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));
        if (running) {
            Squads.requireBoth(match);
        }
        match.setSimulatorRunning(running);
        match.setStatus(running ? "LIVE" : match.getStatus());
        match.setUpdatedAt(Instant.now());
        matchRepository.save(match);
        return scoreboardService.buildScoreboard(match);
    }

    @Transactional
    public ScoreboardView resetMatch(String matchId) {
        Match match = matchRepository.findByIdForUpdate(matchId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));
        Squads.requireBoth(match);

        // Keep the run that just ended so viewers who reconnect across the restart still get the
        // balls they missed. Anything older is removed.
        int endedLoop = match.getLoopCount();
        commentaryRepository.deleteForLoopsBefore(matchId, endedLoop);
        ballRepository.deleteByMatchIdAndLoopNoLessThan(matchId, endedLoop);
        summaryRepository.deleteByMatchId(matchId);
        // Scored predictions stay on the leaderboard; those for overs that were never completed are void
        predictionRepository.deleteByMatchIdAndStatus(matchId, "PENDING");
        ballRepository.flush();

        match.setCurrentInnings(1);
        match.setBattingTeam(match.getTeamA());
        match.setBowlingTeam(match.getTeamB());
        match.setTargetRuns(null);
        saveLineup(match, nextLineup(match, List.of()));
        match.setStatus("LIVE");
        match.setLoopCount(endedLoop + 1);
        // lastSeq carries on: clients use seq to order balls and to resume after a disconnect
        match.setUpdatedAt(Instant.now());
        matchRepository.save(match);

        int newLoop = match.getLoopCount();
        afterCommit(() -> wsEventPublisher.publishMatchReset(matchId, newLoop));
        return scoreboardService.buildScoreboard(match);
    }

    @Transactional
    public BallEventView simulateNextBall(String matchId, SimulateRequest override) {
        Match match = matchRepository.findByIdForUpdate(matchId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));

        Squads.requireBoth(match);
        match.setStatus("LIVE");

        List<Ball> allBalls = ballRepository.findCurrentBalls(matchId);
        int currentInnings = match.getCurrentInnings();
        final int activeInnings = currentInnings;
        int maxLegal = match.getTotalOvers() * 6;

        // Inspect current innings state
        List<Ball> inningsBalls = allBalls.stream().filter(b -> b.getInnings() == activeInnings).toList();
        int legalCount = (int) inningsBalls.stream().filter(Ball::isLegal).count();
        int inningsRuns = inningsBalls.stream().mapToInt(Ball::getTotalRuns).sum();
        int inningsWickets = (int) inningsBalls.stream().filter(Ball::isWicket).count();

        // Check if current innings has already finished — transition or loop forever
        boolean chased = currentInnings == 2 && match.getTargetRuns() != null && inningsRuns >= match.getTargetRuns();
        if (legalCount >= maxLegal || inningsWickets >= 10 || chased) {
            if (currentInnings == 1) {
                match.setTargetRuns(inningsRuns + 1);
                match.setCurrentInnings(2);
                match.setBattingTeam(match.getTeamB());
                match.setBowlingTeam(match.getTeamA());
                match.setUpdatedAt(Instant.now());
                matchRepository.save(match);

                currentInnings = 2;
                inningsBalls = List.of();
                legalCount = 0;
                inningsRuns = 0;
                inningsWickets = 0;
            } else {
                // Loop seamlessly forever for the always-live demo match
                resetMatch(matchId);
                return simulateNextBall(matchId, override);
            }
        }

        int overNo = (legalCount / 6) + 1;
        Lineup lineup = nextLineup(match, inningsBalls);
        String striker = lineup.striker();
        String nonStriker = lineup.nonStriker();
        String bowler = lineup.bowler();

        // Roll realistic cricket delivery (or apply admin override)
        Outcome outcome = (override != null && (override.runs() != null || override.wicket() != null || override.extraType() != null))
            ? buildForcedOutcome(override)
            : generateRealisticOutcome();

        int newSeq = match.getLastSeq() + 1;
        int ballInOver = outcome.legal ? (legalCount % 6) + 1 : (legalCount % 6);

        Ball ball = new Ball();
        ball.setMatchId(matchId);
        ball.setSeq(newSeq);
        ball.setLoopNo(match.getLoopCount());
        ball.setInnings(currentInnings);
        ball.setOverNo(overNo);
        ball.setBallInOver(ballInOver);
        ball.setRunsOffBat(outcome.runsOffBat);
        ball.setExtrasRuns(outcome.extrasRuns);
        ball.setTotalRuns(outcome.runsOffBat + outcome.extrasRuns);
        ball.setExtraType(outcome.extraType);
        ball.setLegal(outcome.legal);
        ball.setWicket(outcome.wicket);
        ball.setWicketType(outcome.wicketType);
        ball.setBatter(striker);
        ball.setNonStriker(nonStriker);
        ball.setBowler(bowler);
        ball.setEventSummary(buildEventSummary(ball));
        ball.setCreatedAt(Instant.now());

        // 1. Persist ball and update match sequence FIRST
        ball = ballRepository.saveAndFlush(ball);
        match.setLastSeq(newSeq);
        match.setUpdatedAt(Instant.now());
        matchRepository.save(match);

        // 2. If over just completed (6 legal balls), score predictions transaction-safely
        if (ball.isLegal() && ball.getBallInOver() == 6) {
            predictionService.scoreCompletedOver(matchId, match.getLoopCount(), currentInnings, overNo);
        }

        // 3. Recompute scoreboard strictly from persisted deliveries
        List<Ball> updatedAllBalls = new java.util.ArrayList<>(allBalls);
        updatedAllBalls.add(ball);

        // Trigger innings summary if this delivery ended an innings
        boolean inningsEnded = (ball.isLegal() && legalCount + 1 >= maxLegal)
            || (ball.isWicket() && inningsWickets + 1 >= 10)
            || (currentInnings == 2 && match.getTargetRuns() != null && inningsRuns + ball.getTotalRuns() >= match.getTargetRuns());

        // Record who faces and bowls the next ball, so "who is bowling?" is answered from the database
        List<Ball> inningsSoFar = new java.util.ArrayList<>(inningsBalls);
        inningsSoFar.add(ball);
        saveLineup(match, inningsEnded ? null : nextLineup(match, inningsSoFar));

        // Only the demo match loops forever; any other match stops when it is won, lost or tied
        if (inningsEnded && currentInnings == 2 && !matchId.equals(demoMatchId)) {
            match.setSimulatorRunning(false);
            match.setStatus("COMPLETED");
        }

        ScoreboardView board = scoreboardService.computeFromBalls(match, updatedAllBalls);

        BallEventView event = new BallEventView(
            "ball",
            ball.getId(),
            ball.getMatchId(),
            ball.getSeq(),
            ball.getInnings(),
            ball.getOverNo(),
            ball.getBallInOver(),
            ball.getOverNotation(),
            ball.getRunsOffBat(),
            ball.getExtrasRuns(),
            ball.getTotalRuns(),
            ball.getExtraType(),
            ball.isLegal(),
            ball.isWicket(),
            ball.getWicketType(),
            ball.getBatter(),
            ball.getNonStriker(),
            ball.getBowler(),
            ball.getEventSummary(),
            null,
            null,
            board,
            ball.getCreatedAt()
        );

        Ball savedBall = ball;
        Match snapshot = cloneMatch(match);
        int completedInnings = currentInnings;
        int totalRunsAfter = board.totalRuns();
        int wicketsAfter = board.wickets();
        String battingTeam = match.getBattingTeam();

        // 4. Broadcast AFTER DB commit so reconnecting clients can immediately read seq from Postgres
        afterCommit(() -> {
            wsEventPublisher.publishBall(event);
            // 5. Async AI commentary — NEVER blocks live feed
            aiCommentaryService.submit(savedBall, battingTeam, totalRunsAfter, wicketsAfter);
            if (inningsEnded) {
                summaryService.generateSummaryAsync(snapshot, completedInnings);
            }
        });

        return event;
    }

    /** Who bats and bowls the ball after the given ones, applying strike rotation, wickets and over changes. */
    private Lineup nextLineup(Match match, List<Ball> inningsBalls) {
        List<String> battersOrder = Squads.of(match.getBattingTeam()).batters();
        List<String> bowlersOrder = Squads.of(match.getBowlingTeam()).bowlers();

        int completedOvers = (int) inningsBalls.stream().filter(Ball::isLegal).count() / 6;
        String bowler = bowlersOrder.get(completedOvers % bowlersOrder.size());
        if (inningsBalls.isEmpty()) {
            return new Lineup(battersOrder.get(0), battersOrder.get(1), bowler);
        }

        Ball prev = inningsBalls.get(inningsBalls.size() - 1);
        String striker = prev.getBatter();
        String nonStriker = prev.getNonStriker();
        if (prev.isWicket()) {
            int wickets = (int) inningsBalls.stream().filter(Ball::isWicket).count();
            striker = battersOrder.get(Math.min(wickets + 1, battersOrder.size() - 1));
        }

        int runsForStrike = switch (prev.getExtraType()) {
            case "WIDE" -> Math.max(0, prev.getExtrasRuns() - 1);
            case "NO_BALL" -> prev.getRunsOffBat();
            default -> prev.getTotalRuns();
        };
        boolean crossed = !prev.isWicket() && runsForStrike % 2 == 1;
        boolean overEnded = prev.isLegal() && prev.getBallInOver() == 6;
        return crossed == overEnded
            ? new Lineup(striker, nonStriker, bowler)
            : new Lineup(nonStriker, striker, bowler);
    }

    private void saveLineup(Match match, Lineup lineup) {
        match.setCurrentStriker(lineup == null ? null : lineup.striker());
        match.setCurrentNonStriker(lineup == null ? null : lineup.nonStriker());
        match.setCurrentBowler(lineup == null ? null : lineup.bowler());
    }

    private Outcome generateRealisticOutcome() {
        int roll = random.nextInt(100);
        if (roll < 20) return new Outcome(0, 0, "NONE", true, false, null);
        if (roll < 50) return new Outcome(1, 0, "NONE", true, false, null);
        if (roll < 64) return new Outcome(2, 0, "NONE", true, false, null);
        if (roll < 67) return new Outcome(3, 0, "NONE", true, false, null);
        if (roll < 80) return new Outcome(4, 0, "NONE", true, false, null);
        if (roll < 88) return new Outcome(6, 0, "NONE", true, false, null);
        if (roll < 93) {
            String wType = WICKET_TYPES.get(random.nextInt(WICKET_TYPES.size()));
            return new Outcome(0, 0, "NONE", true, true, wType);
        }
        if (roll < 96) return new Outcome(0, 1, "WIDE", false, false, null);
        if (roll < 98) {
            int batRuns = random.nextBoolean() ? 1 : 4;
            return new Outcome(batRuns, 1, "NO_BALL", false, false, null);
        }
        return random.nextBoolean()
            ? new Outcome(0, 1, "BYE", true, false, null)
            : new Outcome(0, 1, "LEG_BYE", true, false, null);
    }

    private Outcome buildForcedOutcome(SimulateRequest req) {
        String extra = req.extraType() == null ? "NONE" : req.extraType().trim().toUpperCase();
        boolean isWicket = Boolean.TRUE.equals(req.wicket());
        int runs = req.runs() == null ? 0 : Math.max(0, Math.min(6, req.runs()));

        if (isWicket) {
            return new Outcome(0, 0, "NONE", true, true, "caught");
        }
        return switch (extra) {
            case "WIDE" -> new Outcome(0, Math.max(1, runs), "WIDE", false, false, null);
            case "NO_BALL" -> new Outcome(runs, 1, "NO_BALL", false, false, null);
            case "BYE" -> new Outcome(0, Math.max(1, runs), "BYE", true, false, null);
            case "LEG_BYE" -> new Outcome(0, Math.max(1, runs), "LEG_BYE", true, false, null);
            default -> new Outcome(runs, 0, "NONE", true, false, null);
        };
    }

    private String buildEventSummary(Ball b) {
        if (b.isWicket()) {
            return "WICKET! " + b.getBatter() + " " + b.getWicketType() + " off " + b.getBowler();
        }
        return switch (b.getExtraType()) {
            case "WIDE" -> b.getExtrasRuns() + " Wide(s) by " + b.getBowler();
            case "NO_BALL" -> "No-Ball! " + b.getTotalRuns() + " total run(s)";
            case "BYE" -> b.getExtrasRuns() + " Bye(s)";
            case "LEG_BYE" -> b.getExtrasRuns() + " Leg-Bye(s)";
            default -> switch (b.getRunsOffBat()) {
                case 6 -> "SIX by " + b.getBatter() + "!";
                case 4 -> "FOUR by " + b.getBatter() + "!";
                case 0 -> "Dot ball";
                default -> b.getRunsOffBat() + " run(s) by " + b.getBatter();
            };
        };
    }

    private Match cloneMatch(Match m) {
        Match copy = new Match();
        copy.setId(m.getId());
        copy.setTitle(m.getTitle());
        copy.setTeamA(m.getTeamA());
        copy.setTeamB(m.getTeamB());
        copy.setTotalOvers(m.getTotalOvers());
        copy.setCurrentInnings(m.getCurrentInnings());
        copy.setBattingTeam(m.getBattingTeam());
        copy.setBowlingTeam(m.getBowlingTeam());
        copy.setTargetRuns(m.getTargetRuns());
        copy.setLoopCount(m.getLoopCount());
        return copy;
    }

    private void afterCommit(Runnable runnable) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    runnable.run();
                }
            });
        } else {
            runnable.run();
        }
    }

    private record Lineup(String striker, String nonStriker, String bowler) {}

    private record Outcome(int runsOffBat, int extrasRuns, String extraType, boolean legal, boolean wicket, String wicketType) {}
}
