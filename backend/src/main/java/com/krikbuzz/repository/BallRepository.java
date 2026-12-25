package com.krikbuzz.repository;

import com.krikbuzz.entity.Ball;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface BallRepository extends JpaRepository<Ball, Long> {

    List<Ball> findByMatchIdAndSeqGreaterThanOrderBySeqAsc(String matchId, int since);

    /** Balls of the current run of the match. Everything scored or displayed is based on these. */
    @Query("SELECT b FROM Ball b WHERE b.matchId = :matchId AND b.loopNo = (SELECT m.loopCount FROM Match m WHERE m.id = :matchId) ORDER BY b.seq ASC")
    List<Ball> findCurrentBalls(@Param("matchId") String matchId);

    List<Ball> findByMatchIdAndLoopNoOrderBySeqAsc(String matchId, int loopNo);

    List<Ball> findByMatchIdAndInningsOrderBySeqAsc(String matchId, int innings);

    List<Ball> findByMatchIdAndInningsAndOverNoOrderBySeqAsc(String matchId, int innings, int overNo);

    Optional<Ball> findTopByMatchIdOrderBySeqDesc(String matchId);

    @Query("SELECT COALESCE(MAX(b.seq), 0) FROM Ball b WHERE b.matchId = :matchId")
    int findMaxSeqByMatchId(@Param("matchId") String matchId);

    @Query("SELECT COALESCE(SUM(b.totalRuns), 0) FROM Ball b WHERE b.matchId = :matchId AND b.loopNo = (SELECT m.loopCount FROM Match m WHERE m.id = :matchId) AND b.innings = :innings AND b.overNo = :overNo")
    int sumRunsInOver(@Param("matchId") String matchId, @Param("innings") int innings, @Param("overNo") int overNo);

    @Query("SELECT COUNT(b) FROM Ball b WHERE b.matchId = :matchId AND b.loopNo = (SELECT m.loopCount FROM Match m WHERE m.id = :matchId) AND b.innings = :innings AND b.overNo = :overNo AND b.legal = true")
    int countLegalBallsInOver(@Param("matchId") String matchId, @Param("innings") int innings, @Param("overNo") int overNo);

    @Query("SELECT COUNT(b) FROM Ball b WHERE b.matchId = :matchId AND b.loopNo = (SELECT m.loopCount FROM Match m WHERE m.id = :matchId) AND b.innings = :innings AND b.overNo = :overNo")
    int countBallsInOver(@Param("matchId") String matchId, @Param("innings") int innings, @Param("overNo") int overNo);

    void deleteByMatchIdAndLoopNoLessThan(String matchId, int loopNo);
}
