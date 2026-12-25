package com.krikbuzz.repository;

import com.krikbuzz.entity.AiCommentary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface AiCommentaryRepository extends JpaRepository<AiCommentary, Long> {
    Optional<AiCommentary> findByMatchIdAndSeq(String matchId, int seq);
    List<AiCommentary> findByMatchIdAndSeqGreaterThanOrderBySeqAsc(String matchId, int since);
    List<AiCommentary> findByMatchIdOrderBySeqAsc(String matchId);

    @Modifying
    @Query("DELETE FROM AiCommentary c WHERE c.ballId IN (SELECT b.id FROM Ball b WHERE b.matchId = :matchId AND b.loopNo < :loopNo)")
    void deleteForLoopsBefore(@Param("matchId") String matchId, @Param("loopNo") int loopNo);
}
