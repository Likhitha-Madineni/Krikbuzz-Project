package com.krikbuzz.repository;

import com.krikbuzz.entity.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    @Query("SELECT c FROM ChatMessage c JOIN FETCH c.user WHERE c.matchId = :matchId ORDER BY c.createdAt DESC")
    List<ChatMessage> findRecentByMatchId(@Param("matchId") String matchId, Pageable pageable);

    void deleteByMatchId(String matchId);
}
