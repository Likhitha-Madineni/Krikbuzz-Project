package com.krikbuzz.repository;

import com.krikbuzz.entity.InningsSummary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface InningsSummaryRepository extends JpaRepository<InningsSummary, Long> {
    Optional<InningsSummary> findByMatchIdAndInnings(String matchId, int innings);
    List<InningsSummary> findByMatchIdOrderByInningsAsc(String matchId);
    void deleteByMatchId(String matchId);
}
