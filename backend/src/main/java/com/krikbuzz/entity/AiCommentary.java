package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "ai_commentary",
    uniqueConstraints = @UniqueConstraint(name = "uq_ai_commentary_match_seq", columnNames = {"match_id", "seq"})
)
public class AiCommentary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ball_id", nullable = false, unique = true)
    private Long ballId;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(nullable = false)
    private int seq;

    @Column(name = "commentary_text", nullable = false, columnDefinition = "TEXT")
    private String commentaryText;

    @Column(nullable = false, length = 32)
    private String source = "gemini";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public AiCommentary() {}

    public AiCommentary(Long ballId, String matchId, int seq, String commentaryText, String source) {
        this.ballId = ballId;
        this.matchId = matchId;
        this.seq = seq;
        this.commentaryText = commentaryText;
        this.source = source;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getBallId() { return ballId; }
    public String getMatchId() { return matchId; }
    public int getSeq() { return seq; }
    public String getCommentaryText() { return commentaryText; }
    public String getSource() { return source; }
    public Instant getCreatedAt() { return createdAt; }
}
