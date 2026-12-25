package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "chat_messages")
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 500)
    private String text;

    @Column(name = "moderated_status", nullable = false, length = 24)
    private String moderatedStatus = "APPROVED";

    @Column(name = "moderation_source", nullable = false, length = 32)
    private String moderationSource = "gemini";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public ChatMessage() {}

    public ChatMessage(String matchId, User user, String text, String moderationSource) {
        this.matchId = matchId;
        this.user = user;
        this.text = text;
        this.moderatedStatus = "APPROVED";
        this.moderationSource = moderationSource;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getMatchId() { return matchId; }
    public User getUser() { return user; }
    public String getText() { return text; }
    public String getModeratedStatus() { return moderatedStatus; }
    public String getModerationSource() { return moderationSource; }
    public Instant getCreatedAt() { return createdAt; }
}
