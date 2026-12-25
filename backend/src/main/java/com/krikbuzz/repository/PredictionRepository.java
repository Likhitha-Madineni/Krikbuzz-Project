package com.krikbuzz.repository;

import com.krikbuzz.entity.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PredictionRepository extends JpaRepository<Prediction, Long> {

    boolean existsByMatchIdAndLoopNoAndUserIdAndInningsAndOverNo(String matchId, int loopNo, Long userId, int innings, int overNo);

    List<Prediction> findByMatchIdAndLoopNoAndInningsAndOverNoAndStatus(String matchId, int loopNo, int innings, int overNo, String status);

    @Query("SELECT p FROM Prediction p JOIN FETCH p.user WHERE p.matchId = :matchId AND p.user.id = :userId ORDER BY p.createdAt DESC")
    List<Prediction> findUserPredictions(@Param("matchId") String matchId, @Param("userId") Long userId);

    @Query("""
        SELECT p.user.id, p.user.name,
               COALESCE(SUM(CASE WHEN p.status = 'SCORED' THEN p.pointsAwarded ELSE 0 END), 0),
               SUM(CASE WHEN p.status = 'SCORED' AND p.pointsAwarded = 10 THEN 1 ELSE 0 END),
               SUM(CASE WHEN p.status = 'SCORED' AND p.pointsAwarded = 3 THEN 1 ELSE 0 END),
               COUNT(p)
        FROM Prediction p
        WHERE p.matchId = :matchId
        GROUP BY p.user.id, p.user.name
        ORDER BY COALESCE(SUM(CASE WHEN p.status = 'SCORED' THEN p.pointsAwarded ELSE 0 END), 0) DESC,
                 SUM(CASE WHEN p.status = 'SCORED' AND p.pointsAwarded = 10 THEN 1 ELSE 0 END) DESC,
                 p.user.name ASC
        """)
    List<Object[]> findLeaderboardRows(@Param("matchId") String matchId);

    void deleteByMatchIdAndStatus(String matchId, String status);
}
