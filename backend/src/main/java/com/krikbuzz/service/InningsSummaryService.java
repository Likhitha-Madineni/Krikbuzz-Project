package com.krikbuzz.service;

import com.krikbuzz.ai.GeminiClient;
import com.krikbuzz.dto.MatchDtos.BatterStat;
import com.krikbuzz.dto.MatchDtos.BowlerStat;
import com.krikbuzz.dto.MatchDtos.InningsSummaryView;
import com.krikbuzz.dto.MatchDtos.ScoreboardView;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.InningsSummary;
import com.krikbuzz.entity.Match;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsSummaryRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.websocket.WsEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Bonus / G2: Generates an AI innings summary with 3 grounded highlights when an innings concludes.
 */
@Service
public class InningsSummaryService {

    private static final Logger log = LoggerFactory.getLogger(InningsSummaryService.class);

    private static final String SYSTEM_PROMPT = """
        Summarize the completed cricket innings using ONLY the verified stats provided.
        Return EXACTLY 4 lines:
        SUMMARY: <one concise summary sentence>
        H1: <highlight 1>
        H2: <highlight 2>
        H3: <highlight 3>
        Never invent numbers or players outside the provided stats.
        """;

    private final InningsSummaryRepository summaryRepository;
    private final BallRepository ballRepository;
    private final MatchRepository matchRepository;
    private final ScoreboardService scoreboardService;
    private final GeminiClient geminiClient;
    private final WsEventPublisher wsEventPublisher;

    public InningsSummaryService(
        InningsSummaryRepository summaryRepository,
        BallRepository ballRepository,
        MatchRepository matchRepository,
        ScoreboardService scoreboardService,
        GeminiClient geminiClient,
        WsEventPublisher wsEventPublisher
    ) {
        this.summaryRepository = summaryRepository;
        this.ballRepository = ballRepository;
        this.matchRepository = matchRepository;
        this.scoreboardService = scoreboardService;
        this.geminiClient = geminiClient;
        this.wsEventPublisher = wsEventPublisher;
    }

    @Async("aiExecutor")
    public void generateSummaryAsync(Match matchSnapshot, int completedInnings) {
        try {
            if (summaryRepository.findByMatchIdAndInnings(matchSnapshot.getId(), completedInnings).isPresent()) {
                return;
            }
            List<Ball> balls = ballRepository.findCurrentBalls(matchSnapshot.getId());
            Match temp = new Match();
            temp.setId(matchSnapshot.getId());
            temp.setTitle(matchSnapshot.getTitle());
            temp.setCurrentInnings(completedInnings);
            temp.setBattingTeam(completedInnings == 1 ? matchSnapshot.getTeamA() : matchSnapshot.getTeamB());
            temp.setBowlingTeam(completedInnings == 1 ? matchSnapshot.getTeamB() : matchSnapshot.getTeamA());
            temp.setTotalOvers(matchSnapshot.getTotalOvers());
            temp.setStatus("LIVE");

            ScoreboardView board = scoreboardService.computeFromBalls(temp, balls);
            if (board.legalBalls() == 0 && board.totalRuns() == 0) {
                return;
            }

            BatterStat topBatter = board.battingCard().stream()
                .max(Comparator.comparingInt(BatterStat::runs)).orElse(null);
            BowlerStat topBowler = board.bowlingCard().stream()
                .max(Comparator.comparingInt(BowlerStat::wickets)).orElse(null);
            long boundaries = board.battingCard().stream().mapToLong(b -> b.fours() + b.sixes()).sum();

            String facts = String.format(
                "Innings %d: %s scored %d/%d in %s overs (RR %.2f). Top batter: %s. Top bowler: %s. Total boundaries: %d.",
                completedInnings, board.battingTeam(), board.totalRuns(), board.wickets(), board.overs(), board.runRate(),
                topBatter == null ? "N/A" : topBatter.name() + " " + topBatter.runs() + "(" + topBatter.balls() + ")",
                topBowler == null ? "N/A" : topBowler.name() + " " + topBowler.wickets() + "/" + topBowler.runs(),
                boundaries
            );

            String summaryText = String.format("%s finished innings %d at %d/%d in %s overs (RR %.2f).",
                board.battingTeam(), completedInnings, board.totalRuns(), board.wickets(), board.overs(), board.runRate());
            String h1 = topBatter != null
                ? String.format("%s led the batting with %d off %d balls (%d fours, %d sixes).",
                    topBatter.name(), topBatter.runs(), topBatter.balls(), topBatter.fours(), topBatter.sixes())
                : "Solid team contribution across the innings.";
            String h2 = topBowler != null
                ? String.format("%s topped the bowling with %d wicket(s) for %d runs in %s overs.",
                    topBowler.name(), topBowler.wickets(), topBowler.runs(), topBowler.overs())
                : "Tight bowling kept the pressure on.";
            String h3 = String.format("The batting side struck %d total boundaries (fours and sixes).", boundaries);
            String source = "fallback";

            Optional<String> ai = geminiClient.generate(SYSTEM_PROMPT, facts, 0.25, 180);
            if (ai.isPresent()) {
                for (String line : ai.get().split("\\R")) {
                    String trimmed = line.trim();
                    if (trimmed.startsWith("SUMMARY:")) summaryText = trimmed.substring(8).trim();
                    else if (trimmed.startsWith("H1:")) h1 = trimmed.substring(3).trim();
                    else if (trimmed.startsWith("H2:")) h2 = trimmed.substring(3).trim();
                    else if (trimmed.startsWith("H3:")) h3 = trimmed.substring(3).trim();
                }
                source = "gemini";
            }

            // The match may have restarted while the summary was being written
            boolean sameLoop = matchRepository.findById(matchSnapshot.getId())
                .map(m -> m.getLoopCount() == matchSnapshot.getLoopCount())
                .orElse(false);
            if (!sameLoop) {
                return;
            }

            InningsSummary saved = summaryRepository.save(new InningsSummary(
                matchSnapshot.getId(), completedInnings, board.battingTeam(),
                board.totalRuns(), board.wickets(), board.overs(),
                summaryText, h1, h2, h3, source
            ));
            wsEventPublisher.publishInningsSummary(toView(saved));
        } catch (Exception ex) {
            log.warn("Failed to generate innings summary for match={} innings={}: {}",
                matchSnapshot.getId(), completedInnings, ex.getMessage());
        }
    }

    public static InningsSummaryView toView(InningsSummary s) {
        return new InningsSummaryView(
            s.getMatchId(), s.getInnings(), s.getBattingTeam(),
            s.getTotalRuns(), s.getWickets(), s.getOversDisplay(),
            s.getSummaryText(),
            List.of(s.getHighlight1(), s.getHighlight2(), s.getHighlight3()),
            s.getSource(), s.getCreatedAt()
        );
    }
}
