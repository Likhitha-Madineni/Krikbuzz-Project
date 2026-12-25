package com.krikbuzz;

import com.krikbuzz.dto.MatchDtos.ScoreboardView;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Match;
import com.krikbuzz.service.ScoreboardService;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ScoreboardServiceTest {

    private final ScoreboardService scoreboardService = new ScoreboardService(null);

    @Test
    void computesRunsWicketsOversAndRunRateExcludingIllegalBalls() {
        Match match = new Match();
        match.setId("demo");
        match.setTitle("IND vs AUS");
        match.setTeamA("India");
        match.setTeamB("Australia");
        match.setBattingTeam("India");
        match.setBowlingTeam("Australia");
        match.setTotalOvers(5);
        match.setCurrentInnings(1);
        match.setStatus("LIVE");

        Ball b1 = makeBall(1, 1, 1, 1, 4, 0, "NONE", true, false, null, "Rohit Sharma", "Virat Kohli", "Mitchell Starc");
        Ball b2 = makeBall(2, 1, 1, 1, 0, 1, "WIDE", false, false, null, "Rohit Sharma", "Virat Kohli", "Mitchell Starc");
        Ball b3 = makeBall(3, 1, 1, 2, 6, 0, "NONE", true, false, null, "Rohit Sharma", "Virat Kohli", "Mitchell Starc");
        Ball b4 = makeBall(4, 1, 1, 2, 1, 1, "NO_BALL", false, false, null, "Rohit Sharma", "Virat Kohli", "Mitchell Starc");
        Ball b5 = makeBall(5, 1, 1, 3, 0, 0, "NONE", true, true, "bowled", "Rohit Sharma", "Virat Kohli", "Mitchell Starc");

        ScoreboardView board = scoreboardService.computeFromBalls(match, List.of(b1, b2, b3, b4, b5));

        assertEquals(13, board.totalRuns());
        assertEquals(1, board.wickets());
        assertEquals(3, board.legalBalls(), "Only legal deliveries count toward overs");
        assertEquals("0.3", board.overs());
        assertEquals(26.0, board.runRate(), 0.01);
        assertEquals(2, board.nextPredictableOver(), "Over 1 has started, so next predictable over is 2");
    }

    private Ball makeBall(
        int seq, int innings, int overNo, int ballInOver,
        int runsOffBat, int extras, String extraType,
        boolean legal, boolean wicket, String wicketType,
        String batter, String nonStriker, String bowler
    ) {
        Ball b = new Ball();
        b.setMatchId("demo");
        b.setSeq(seq);
        b.setInnings(innings);
        b.setOverNo(overNo);
        b.setBallInOver(ballInOver);
        b.setRunsOffBat(runsOffBat);
        b.setExtrasRuns(extras);
        b.setTotalRuns(runsOffBat + extras);
        b.setExtraType(extraType);
        b.setLegal(legal);
        b.setWicket(wicket);
        b.setWicketType(wicketType);
        b.setBatter(batter);
        b.setNonStriker(nonStriker);
        b.setBowler(bowler);
        b.setEventSummary("test");
        return b;
    }
}
