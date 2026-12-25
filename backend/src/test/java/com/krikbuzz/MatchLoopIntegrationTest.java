package com.krikbuzz;

import com.krikbuzz.dto.MatchDtos.BallEventView;
import com.krikbuzz.dto.SimulateDtos.SimulateRequest;
import com.krikbuzz.entity.Match;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.service.MatchQueryService;
import com.krikbuzz.simulator.BallSimulatorService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Regression tests for bugs found in the M1-M7 audit. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MatchLoopIntegrationTest {

    private static final String MATCH = "loop-test";
    private static final SimulateRequest WICKET = new SimulateRequest("step", null, true, null);
    private static final SimulateRequest SINGLE = new SimulateRequest("step", 1, null, null);

    @Autowired private BallSimulatorService simulator;
    @Autowired private MatchQueryService matchQueryService;
    @Autowired private MatchRepository matchRepository;
    @Autowired private MockMvc mockMvc;
    @Autowired private com.krikbuzz.service.PredictionService predictionService;
    @Autowired private com.krikbuzz.repository.UserRepository userRepository;

    @BeforeEach
    void freshMatch() {
        if (!matchRepository.existsById(MATCH)) {
            Match m = new Match();
            m.setId(MATCH);
            m.setTitle("India vs Australia");
            m.setTeamA("India");
            m.setTeamB("Australia");
            m.setTeamAShort("IND");
            m.setTeamBShort("AUS");
            m.setVenue("Test ground");
            m.setFormat("T20");
            m.setTotalOvers(5);
            m.setStatus("LIVE");
            m.setCurrentInnings(1);
            m.setBattingTeam("India");
            m.setBowlingTeam("Australia");
            m.setSimulatorRunning(false);
            matchRepository.save(m);
        }
        simulator.resetMatch(MATCH);
    }

    @Test
    void seqContinuesAcrossRestartAndReturningViewerGetsBothSides() {
        int last = 0;
        for (int i = 0; i < 5; i++) last = simulator.simulateNextBall(MATCH, SINGLE).seq();
        simulator.resetMatch(MATCH);
        for (int i = 0; i < 3; i++) simulator.simulateNextBall(MATCH, SINGLE);

        List<Integer> replay = seqs(matchQueryService.getBallsSince(MATCH, last - 2));
        assertEquals(List.of(last - 1, last, last + 1, last + 2, last + 3), replay);
        assertEquals(List.of(last + 1, last + 2, last + 3), seqs(matchQueryService.getBallsSince(MATCH, 0)),
            "A new viewer only gets the current match");
        assertEquals(3, matchQueryService.getBallsSince(MATCH, 0).get(2).scoreboard().totalRuns());
    }

    @Test
    void battersComeInOrderWithoutSkippingOrRepeating() {
        List<String> dismissed = new ArrayList<>();
        for (int i = 0; i < 10; i++) dismissed.add(simulator.simulateNextBall(MATCH, WICKET).batter());
        assertEquals("Suryakumar Yadav", dismissed.get(1));
        assertEquals(10, dismissed.stream().distinct().count());
    }

    @Test
    void clientMistakesReturn4xxNot500() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{bad"))
            .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/matches/" + MATCH + "/balls?since=abc")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/matches/" + MATCH + "/a/b/c")).andExpect(status().isNotFound());
    }

    @Test
    void pointsSurviveRestartAndTheSameOverCanBePredictedAgain() {
        var user = userRepository.save(new com.krikbuzz.entity.User("Loop Fan", "loop" + System.nanoTime() + "@example.com", "x",
            com.krikbuzz.security.Role.FAN));
        var overOne = new com.krikbuzz.dto.PredictionDtos.CreatePredictionRequest(1, 1, "6-10");
        predictionService.submitPrediction(MATCH, user.getId(), overOne);
        for (int i = 0; i < 6; i++) simulator.simulateNextBall(MATCH, SINGLE);
        simulator.resetMatch(MATCH);

        predictionService.submitPrediction(MATCH, user.getId(), overOne);
        var row = predictionService.getLeaderboard(MATCH).leaderboard().stream()
            .filter(e -> e.userId().equals(user.getId())).findFirst().orElseThrow();
        assertEquals(10, row.totalPoints());
        assertEquals(2, row.totalPredictions());
    }

    @Test
    void teamWithoutPlayerListIsRejectedInsteadOfBorrowingNames() {
        Match m = matchRepository.findById(MATCH).orElseThrow();
        m.setId("no-squad");
        m.setTeamA("Atlantis");
        m.setBattingTeam("Atlantis");
        matchRepository.save(m);
        var ex = assertThrows(com.krikbuzz.exception.ApiException.class, () -> simulator.simulateNextBall("no-squad", SINGLE));
        assertEquals("SQUAD_UNAVAILABLE", ex.getCode());
        assertTrue(matchQueryService.getBallsSince("no-squad", 0).isEmpty());
    }

    private static List<Integer> seqs(List<BallEventView> balls) {
        return balls.stream().map(BallEventView::seq).toList();
    }
}
