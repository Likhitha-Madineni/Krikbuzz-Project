package com.krikbuzz.service;

import com.krikbuzz.dto.PredictionDtos.CreatePredictionRequest;
import com.krikbuzz.dto.PredictionDtos.LeaderboardEntry;
import com.krikbuzz.dto.PredictionDtos.LeaderboardResponse;
import com.krikbuzz.dto.PredictionDtos.PredictionView;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.Prediction;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.PredictionRepository;
import com.krikbuzz.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Over prediction engine (M4):
 * - Buckets: "0-5", "6-10", "11+"
 * - Locked once that over has started (any ball bowled in that over or innings already passed)
 * - Strictly ONE prediction per user per (match, innings, over) enforced by DB unique constraint
 * - Scored automatically when the over completes: 10 exact, 3 adjacent, 0 otherwise
 */
@Service
public class PredictionService {

    private static final Logger log = LoggerFactory.getLogger(PredictionService.class);

    private final PredictionRepository predictionRepository;
    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;
    private final UserRepository userRepository;

    public PredictionService(
        PredictionRepository predictionRepository,
        MatchRepository matchRepository,
        BallRepository ballRepository,
        UserRepository userRepository
    ) {
        this.predictionRepository = predictionRepository;
        this.matchRepository = matchRepository;
        this.ballRepository = ballRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public PredictionView submitPrediction(String matchId, Long userId, CreatePredictionRequest req) {
        // Same lock the simulator takes, so the over cannot start between the check and the insert
        Match match = matchRepository.findByIdForUpdate(matchId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));

        if (req.innings() < 1 || req.innings() > 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_INNINGS", "Innings must be 1 or 2");
        }
        if (req.over() > match.getTotalOvers()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_OVER",
                "Over must be between 1 and " + match.getTotalOvers());
        }

        // Locking rule: cannot predict a past innings or an over that has already started
        if (req.innings() < match.getCurrentInnings()) {
            throw new ApiException(HttpStatus.CONFLICT, "PREDICTION_LOCKED",
                "Innings " + req.innings() + " has already finished");
        }
        int ballsInTargetOver = ballRepository.countBallsInOver(matchId, req.innings(), req.over());
        if (ballsInTargetOver > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "PREDICTION_LOCKED",
                "Over " + req.over() + " has already started — predictions are locked");
        }

        // Prevent duplicate prediction for same user/innings/over
        if (predictionRepository.existsByMatchIdAndLoopNoAndUserIdAndInningsAndOverNo(matchId, match.getLoopCount(), userId, req.innings(), req.over())) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PREDICTION",
                "You have already submitted a prediction for innings " + req.innings() + ", over " + req.over());
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "USER_NOT_FOUND", "User not found"));

        try {
            Prediction saved = predictionRepository.saveAndFlush(
                new Prediction(matchId, match.getLoopCount(), user, req.innings(), req.over(), req.bucket())
            );
            return toView(saved);
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PREDICTION",
                "You have already submitted a prediction for innings " + req.innings() + ", over " + req.over());
        }
    }

    /**
     * Transaction-safe scoring invoked automatically as soon as an over completes (6 legal balls).
     */
    @Transactional
    public int scoreCompletedOver(String matchId, int loopNo, int innings, int overNo) {
        int actualRuns = ballRepository.sumRunsInOver(matchId, innings, overNo);
        List<Prediction> pending = predictionRepository.findByMatchIdAndLoopNoAndInningsAndOverNoAndStatus(
            matchId, loopNo, innings, overNo, "PENDING"
        );
        if (pending.isEmpty()) {
            return 0;
        }

        Instant now = Instant.now();
        for (Prediction p : pending) {
            int points = calculatePoints(p.getBucket(), actualRuns);
            p.setActualRuns(actualRuns);
            p.setPointsAwarded(points);
            p.setStatus("SCORED");
            p.setScoredAt(now);
        }
        predictionRepository.saveAll(pending);
        log.info("Scored {} predictions for match={} innings={} over={} actualRuns={}",
            pending.size(), matchId, innings, overNo, actualRuns);
        return pending.size();
    }

    @Transactional(readOnly = true)
    public LeaderboardResponse getLeaderboard(String matchId) {
        if (!matchRepository.existsById(matchId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId);
        }
        List<Object[]> rows = predictionRepository.findLeaderboardRows(matchId);
        List<LeaderboardEntry> entries = new ArrayList<>();
        int rank = 1;
        for (Object[] row : rows) {
            Long userId = ((Number) row[0]).longValue();
            String userName = (String) row[1];
            int totalPoints = ((Number) row[2]).intValue();
            int exactHits = ((Number) row[3]).intValue();
            int adjacentHits = ((Number) row[4]).intValue();
            int totalPredictions = ((Number) row[5]).intValue();
            entries.add(new LeaderboardEntry(rank++, userId, userName, totalPoints, exactHits, adjacentHits, totalPredictions));
        }
        return new LeaderboardResponse(matchId, entries);
    }

    @Transactional(readOnly = true)
    public List<PredictionView> getUserPredictions(String matchId, Long userId) {
        return predictionRepository.findUserPredictions(matchId, userId).stream()
            .map(this::toView)
            .toList();
    }

    public static String bucketForRuns(int runs) {
        if (runs <= 5) return "0-5";
        if (runs <= 10) return "6-10";
        return "11+";
    }

    public static int bucketIndex(String bucket) {
        return switch (bucket) {
            case "0-5" -> 0;
            case "6-10" -> 1;
            case "11+" -> 2;
            default -> -99;
        };
    }

    public static int calculatePoints(String predictedBucket, int actualRuns) {
        String actualBucket = bucketForRuns(actualRuns);
        int diff = Math.abs(bucketIndex(predictedBucket) - bucketIndex(actualBucket));
        if (diff == 0) return 10;
        if (diff == 1) return 3;
        return 0;
    }

    public PredictionView toView(Prediction p) {
        return new PredictionView(
            p.getId(),
            p.getMatchId(),
            p.getUser().getId(),
            p.getUser().getName(),
            p.getInnings(),
            p.getOverNo(),
            p.getBucket(),
            p.getActualRuns(),
            p.getPointsAwarded(),
            p.getStatus(),
            p.getCreatedAt(),
            p.getScoredAt(),
            p.getLoopNo()
        );
    }
}
