package com.krikbuzz.ai;

import com.krikbuzz.entity.AiCommentary;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.repository.AiCommentaryRepository;
import com.krikbuzz.websocket.MatchWebSocketSessionManager;
import com.krikbuzz.websocket.WsEventPublisher;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.regex.MatchResult;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * One commentary line per delivery, written off the scoring path.
 *
 * Gemini's free tier allows fewer requests per minute than there are balls, so one request covers every ball
 * bowled since the previous request. Gemini is only used while someone is watching the match. If it is
 * unavailable, or a line fails the check, the ball gets a line built from its recorded facts.
 */
@Service
public class AiCommentaryService {

    private static final Logger log = LoggerFactory.getLogger(AiCommentaryService.class);
    private static final int MAX_BATCH = 8;
    private static final long FRESH_VIEWER_MS = 5 * 60_000L;
    private static final Pattern NUMBERED_LINE = Pattern.compile("^\\W*(\\d+)\\s*[:.)]\\s*(.+)$");
    private static final Pattern NUMBER = Pattern.compile("\\d+");

    private static final String SYSTEM_PROMPT = """
        You are a crisp T20 cricket commentator.
        You get one or more numbered deliveries, oldest first. For EACH one write exactly one energetic
        sentence (max 22 words), on its own line, as: <number>: <sentence>
        RULES:
        - Use ONLY the exact facts of that delivery (over, batter, bowler, runs, extras, wicket, score).
        - NEVER invent crowd sizes, career stats, speeds, shot distances, field positions, or match history.
        - Write figures as digits. No markdown, quotes, or emojis.
        """;

    private final GeminiClient geminiClient;
    private final AiCommentaryRepository commentaryRepository;
    private final WsEventPublisher wsEventPublisher;
    private final MatchWebSocketSessionManager sessionManager;
    private final List<String> models;
    private final long minGapMs;
    private final long idleGapMs;

    private final BlockingQueue<Pending> queue = new LinkedBlockingQueue<>();
    private final Thread worker = new Thread(this::run, "ai-commentary");

    private record Pending(Ball ball, String facts, String fallback) {}

    public AiCommentaryService(
        GeminiClient geminiClient,
        AiCommentaryRepository commentaryRepository,
        WsEventPublisher wsEventPublisher,
        MatchWebSocketSessionManager sessionManager,
        @Value("${app.gemini.commentary-models}") List<String> models,
        @Value("${app.gemini.commentary-min-gap-ms:4500}") long minGapMs,
        @Value("${app.gemini.commentary-idle-gap-ms:15000}") long idleGapMs
    ) {
        this.geminiClient = geminiClient;
        this.commentaryRepository = commentaryRepository;
        this.wsEventPublisher = wsEventPublisher;
        this.sessionManager = sessionManager;
        this.models = models;
        this.minGapMs = minGapMs;
        this.idleGapMs = idleGapMs;
    }

    @PostConstruct
    void start() {
        worker.setDaemon(true);
        worker.start();
    }

    @PreDestroy
    void stop() {
        worker.interrupt();
    }

    /** Returns immediately; the line is saved and broadcast later. */
    public void submit(Ball ball, String battingTeam, int teamRuns, int teamWickets) {
        String facts = String.format(
            "Over %s | %s bowling to %s | Extra: %s | Runs off bat: %d | Extras: %d | Total on ball: %d | Wicket: %s (%s) | Score after ball: %s %d/%d",
            ball.getOverNotation(), ball.getBowler(), ball.getBatter(),
            ball.getExtraType(), ball.getRunsOffBat(), ball.getExtrasRuns(), ball.getTotalRuns(),
            ball.isWicket(), ball.getWicketType() == null ? "none" : ball.getWicketType(),
            battingTeam, teamRuns, teamWickets
        );
        queue.add(new Pending(ball, facts, buildGroundedFallback(ball, teamRuns, teamWickets)));
    }

    private void run() {
        long nextCallAt = 0;
        while (!Thread.currentThread().isInterrupted()) {
            try {
                List<Pending> batch = new ArrayList<>();
                batch.add(queue.take());
                boolean useAi = geminiClient.isConfigured()
                    && sessionManager.isWatched(batch.get(0).ball().getMatchId());
                if (useAi) {
                    String matchId = batch.get(0).ball().getMatchId();
                    long joinedCheck = System.currentTimeMillis();
                    while (System.currentTimeMillis() < nextCallAt) {
                        Thread.sleep(250);
                        if (sessionManager.hasRecentViewer(matchId, System.currentTimeMillis() - joinedCheck)) {
                            nextCallAt = Math.min(nextCallAt, joinedCheck + minGapMs);
                        }
                    }
                }
                queue.drainTo(batch, MAX_BATCH - 1);

                Map<Integer, String> aiLines = Map.of();
                if (useAi) {
                    // Quick for people who just arrived. Later, wait for bigger batches, so a tab left open
                    // does not use up the free daily quota
                    boolean fresh = sessionManager.hasRecentViewer(batch.get(0).ball().getMatchId(), FRESH_VIEWER_MS);
                    nextCallAt = System.currentTimeMillis() + (fresh ? minGapMs : Math.max(minGapMs, idleGapMs));
                    aiLines = askGemini(batch);
                }
                for (int i = 0; i < batch.size(); i++) {
                    publish(batch.get(i), aiLines.get(i + 1));
                }
            } catch (InterruptedException ex) {
                return;
            } catch (Exception ex) {
                log.warn("Commentary batch failed: {}", ex.getMessage());
            }
        }
    }

    /** Lines by position in the batch, starting at 1. Lines quoting a number the ball does not have are dropped. */
    private Map<Integer, String> askGemini(List<Pending> batch) {
        StringBuilder prompt = new StringBuilder();
        for (int i = 0; i < batch.size(); i++) {
            prompt.append(i + 1).append(": ").append(batch.get(i).facts()).append('\n');
        }
        Map<Integer, String> lines = new HashMap<>();
        geminiClient.generateChat(models, SYSTEM_PROMPT,
                List.of(new GeminiClient.Turn("user", prompt.toString())), 0.5, 80 * batch.size())
            .ifPresent(reply -> reply.lines().forEach(line -> {
                Matcher matcher = NUMBERED_LINE.matcher(line.trim());
                if (!matcher.matches()) {
                    return;
                }
                int position = Integer.parseInt(matcher.group(1));
                String text = matcher.group(2).trim();
                if (position >= 1 && position <= batch.size() && text.length() <= 220
                    && numbersIn(batch.get(position - 1).facts()).containsAll(numbersIn(text))) {
                    lines.put(position, text);
                }
            }));
        return lines;
    }

    private static Set<String> numbersIn(String text) {
        return NUMBER.matcher(text).results().map(MatchResult::group).collect(Collectors.toSet());
    }

    private void publish(Pending pending, String aiLine) {
        Ball ball = pending.ball();
        try {
            String source = aiLine != null ? "gemini" : "fallback";
            String text = aiLine != null ? aiLine : pending.fallback();
            commentaryRepository.save(new AiCommentary(ball.getId(), ball.getMatchId(), ball.getSeq(), text, source));
            wsEventPublisher.publishCommentary(ball.getMatchId(), ball.getSeq(), text, source);
        } catch (Exception ex) {
            log.warn("Commentary failed for match={} seq={}: {}", ball.getMatchId(), ball.getSeq(), ex.getMessage());
        }
    }

    private String buildGroundedFallback(Ball ball, int teamRuns, int teamWickets) {
        String score = teamRuns + "/" + teamWickets;
        if (ball.isWicket()) {
            String how = ball.getWicketType() != null ? ball.getWicketType() : "out";
            return String.format("%s to %s, OUT (%s)! Big breakthrough leaves the batting side at %s.",
                ball.getBowler(), ball.getBatter(), how, score);
        }
        return switch (ball.getExtraType()) {
            case "WIDE" -> String.format("Wide ball from %s down the line, %d extra run(s) added; score moves to %s.",
                ball.getBowler(), ball.getExtrasRuns(), score);
            case "NO_BALL" -> String.format("No-ball from %s! %d total run(s) off the delivery, taking the score to %s.",
                ball.getBowler(), ball.getTotalRuns(), score);
            case "BYE" -> String.format("%s sneaks through for %d bye(s); scoreboard reads %s.",
                ball.getBowler(), ball.getExtrasRuns(), score);
            case "LEG_BYE" -> String.format("Off the pads for %d leg-bye(s) as %s looks on; score is %s.",
                ball.getExtrasRuns(), ball.getBowler(), score);
            default -> switch (ball.getRunsOffBat()) {
                case 6 -> String.format("SIX! %s launches %s over the ropes to push the score to %s.",
                    ball.getBatter(), ball.getBowler(), score);
                case 4 -> String.format("FOUR! %s punishes %s to the boundary, moving the total to %s.",
                    ball.getBatter(), ball.getBowler(), score);
                case 0 -> String.format("Dot ball! Tight line from %s to %s; score stays at %s.",
                    ball.getBowler(), ball.getBatter(), score);
                default -> String.format("%s picks up %d run(s) off %s; scoreboard advances to %s.",
                    ball.getBatter(), ball.getRunsOffBat(), ball.getBowler(), score);
            };
        };
    }
}
