package com.krikbuzz.service;

import com.krikbuzz.dto.MatchDtos.BallEventView;
import com.krikbuzz.dto.MatchDtos.InningsSummaryView;
import com.krikbuzz.dto.MatchDtos.MatchSummary;
import com.krikbuzz.dto.MatchDtos.ScoreboardView;
import com.krikbuzz.entity.AiCommentary;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.InningsSummary;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.AiCommentaryRepository;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsSummaryRepository;
import com.krikbuzz.repository.MatchRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class MatchQueryService {

    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;
    private final AiCommentaryRepository commentaryRepository;
    private final InningsSummaryRepository summaryRepository;
    private final ScoreboardService scoreboardService;

    public MatchQueryService(
        MatchRepository matchRepository,
        BallRepository ballRepository,
        AiCommentaryRepository commentaryRepository,
        InningsSummaryRepository summaryRepository,
        ScoreboardService scoreboardService
    ) {
        this.matchRepository = matchRepository;
        this.ballRepository = ballRepository;
        this.commentaryRepository = commentaryRepository;
        this.summaryRepository = summaryRepository;
        this.scoreboardService = scoreboardService;
    }

    @Transactional(readOnly = true)
    public Match getMatchOrThrow(String matchId) {
        return matchRepository.findById(matchId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));
    }

    @Transactional(readOnly = true)
    public List<MatchSummary> listMatches() {
        return matchRepository.findAll().stream()
            .map(match -> {
                ScoreboardView board = scoreboardService.buildScoreboard(match);
                return new MatchSummary(
                    match.getId(),
                    match.getTitle(),
                    match.getTeamA(),
                    match.getTeamB(),
                    match.getTeamAShort(),
                    match.getTeamBShort(),
                    match.getVenue(),
                    match.getFormat(),
                    match.getTotalOvers(),
                    match.getStatus(),
                    match.getCurrentInnings(),
                    match.getBattingTeam(),
                    match.getBowlingTeam(),
                    board.totalRuns(),
                    board.wickets(),
                    board.overs(),
                    board.runRate(),
                    match.getTargetRuns(),
                    match.getLastSeq(),
                    match.isSimulatorRunning()
                );
            })
            .toList();
    }

    @Transactional(readOnly = true)
    public List<BallEventView> getBallsSince(String matchId, int sinceSeq) {
        Match match = getMatchOrThrow(matchId);
        List<Ball> currentBalls = ballRepository.findCurrentBalls(matchId);
        List<Ball> missed = currentBalls.stream().filter(b -> b.getSeq() > sinceSeq).toList();
        Map<Integer, List<Ball>> ballsByLoop = new HashMap<>();
        ballsByLoop.put(match.getLoopCount(), currentBalls);

        // A returning viewer (since > 0) may also have missed the end of the previous run.
        // A new viewer (since = 0) only needs the current one.
        int firstCurrentSeq = currentBalls.isEmpty() ? match.getLastSeq() + 1 : currentBalls.get(0).getSeq();
        if (sinceSeq > 0 && sinceSeq < firstCurrentSeq - 1) {
            missed = ballRepository.findByMatchIdAndSeqGreaterThanOrderBySeqAsc(matchId, sinceSeq);
            for (int loop : missed.stream().map(Ball::getLoopNo).distinct().toList()) {
                ballsByLoop.computeIfAbsent(loop, l -> ballRepository.findByMatchIdAndLoopNoOrderBySeqAsc(matchId, l));
            }
        }

        Map<Integer, AiCommentary> commentaryBySeq = new HashMap<>();
        for (AiCommentary c : commentaryRepository.findByMatchIdAndSeqGreaterThanOrderBySeqAsc(matchId, sinceSeq)) {
            commentaryBySeq.put(c.getSeq(), c);
        }

        ScoreboardView latestBoard = scoreboardService.computeFromBalls(match, currentBalls);

        return missed.stream()
            .map(b -> {
                AiCommentary c = commentaryBySeq.get(b.getSeq());
                // Compute exact scoreboard snapshot up to this ball for accurate replay progression
                List<Ball> loopBalls = ballsByLoop.get(b.getLoopNo());
                List<Ball> upToBall = loopBalls.stream().filter(x -> x.getSeq() <= b.getSeq()).toList();
                Match snapshotMatch = copyForSnapshot(match, b, loopBalls);
                ScoreboardView snapshotBoard = (b.getSeq() == match.getLastSeq())
                    ? latestBoard
                    : scoreboardService.computeFromBalls(snapshotMatch, upToBall);

                return new BallEventView(
                    "ball",
                    b.getId(),
                    b.getMatchId(),
                    b.getSeq(),
                    b.getInnings(),
                    b.getOverNo(),
                    b.getBallInOver(),
                    b.getOverNotation(),
                    b.getRunsOffBat(),
                    b.getExtrasRuns(),
                    b.getTotalRuns(),
                    b.getExtraType(),
                    b.isLegal(),
                    b.isWicket(),
                    b.getWicketType(),
                    b.getBatter(),
                    b.getNonStriker(),
                    b.getBowler(),
                    b.getEventSummary(),
                    c != null ? c.getCommentaryText() : null,
                    c != null ? c.getSource() : null,
                    snapshotBoard,
                    b.getCreatedAt()
                );
            })
            .toList();
    }

    @Transactional(readOnly = true)
    public List<InningsSummaryView> getSummaries(String matchId) {
        getMatchOrThrow(matchId);
        return summaryRepository.findByMatchIdOrderByInningsAsc(matchId).stream()
            .map(InningsSummaryService::toView)
            .toList();
    }

    private Match copyForSnapshot(Match src, Ball ball, List<Ball> loopBalls) {
        int innings = ball.getInnings();
        Match copy = new Match();
        copy.setId(src.getId());
        copy.setTitle(src.getTitle());
        copy.setTeamA(src.getTeamA());
        copy.setTeamB(src.getTeamB());
        copy.setTeamAShort(src.getTeamAShort());
        copy.setTeamBShort(src.getTeamBShort());
        copy.setVenue(src.getVenue());
        copy.setFormat(src.getFormat());
        copy.setTotalOvers(src.getTotalOvers());
        copy.setStatus(src.getStatus());
        copy.setCurrentInnings(innings);
        if (innings == 1) {
            copy.setBattingTeam(src.getTeamA());
            copy.setBowlingTeam(src.getTeamB());
            copy.setTargetRuns(null);
        } else {
            copy.setBattingTeam(src.getTeamB());
            copy.setBowlingTeam(src.getTeamA());
            copy.setTargetRuns(1 + loopBalls.stream()
                .filter(b -> b.getInnings() == 1).mapToInt(Ball::getTotalRuns).sum());
        }
        copy.setLastSeq(ball.getSeq());
        copy.setSimulatorRunning(src.isSimulatorRunning());
        copy.setLoopCount(ball.getLoopNo());
        return copy;
    }
}
