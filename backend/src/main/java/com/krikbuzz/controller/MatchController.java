package com.krikbuzz.controller;

import com.krikbuzz.dto.MatchDtos.BallEventView;
import com.krikbuzz.dto.MatchDtos.InningsSummaryView;
import com.krikbuzz.dto.MatchDtos.MatchSummary;
import com.krikbuzz.dto.MatchDtos.ScoreboardView;
import com.krikbuzz.entity.Match;
import com.krikbuzz.service.MatchQueryService;
import com.krikbuzz.service.ScoreboardService;
import com.krikbuzz.websocket.MatchWebSocketSessionManager;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final MatchQueryService matchQueryService;
    private final ScoreboardService scoreboardService;
    private final MatchWebSocketSessionManager sessionManager;

    public MatchController(
        MatchQueryService matchQueryService,
        ScoreboardService scoreboardService,
        MatchWebSocketSessionManager sessionManager
    ) {
        this.matchQueryService = matchQueryService;
        this.scoreboardService = scoreboardService;
        this.sessionManager = sessionManager;
    }

    @GetMapping
    public Map<String, Object> listMatches() {
        List<MatchSummary> matches = matchQueryService.listMatches();
        return Map.of("matches", matches);
    }

    @GetMapping("/{id}")
    public ScoreboardView getMatch(@PathVariable String id) {
        Match match = matchQueryService.getMatchOrThrow(id);
        return scoreboardService.buildScoreboard(match);
    }

    @GetMapping("/{id}/balls")
    public Map<String, Object> getBallsSince(
        @PathVariable String id,
        @RequestParam(defaultValue = "0") int since
    ) {
        int safeSince = Math.max(0, since);
        Match match = matchQueryService.getMatchOrThrow(id);
        sessionManager.markRead(id);
        List<BallEventView> balls = matchQueryService.getBallsSince(id, safeSince);
        ScoreboardView scoreboard = scoreboardService.buildScoreboard(match);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("matchId", id);
        response.put("since", safeSince);
        response.put("lastSeq", match.getLastSeq());
        response.put("balls", balls);
        response.put("scoreboard", scoreboard);
        return response;
    }

    @GetMapping("/{id}/summaries")
    public Map<String, Object> getInningsSummaries(@PathVariable String id) {
        List<InningsSummaryView> summaries = matchQueryService.getSummaries(id);
        return Map.of("matchId", id, "summaries", summaries);
    }
}
