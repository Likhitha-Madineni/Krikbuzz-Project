package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "predictions",
    uniqueConstraints = @UniqueConstraint(
        name = "uq_predictions_user_over",
        columnNames = {"match_id", "loop_no", "user_id", "innings", "over_no"}
    )
)
public class Prediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Which run of the match this belongs to (see Match.loopCount)
    @Column(name = "loop_no", nullable = false)
    private int loopNo = 1;

    @Column(nullable = false)
    private int innings;

    @Column(name = "over_no", nullable = false)
    private int overNo;

    @Column(nullable = false, length = 16)
    private String bucket;

    @Column(name = "actual_runs")
    private Integer actualRuns;

    @Column(name = "points_awarded")
    private Integer pointsAwarded;

    @Column(nullable = false, length = 16)
    private String status = "PENDING";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "scored_at")
    private Instant scoredAt;

    public Prediction() {}

    public Prediction(String matchId, int loopNo, User user, int innings, int overNo, String bucket) {
        this.matchId = matchId;
        this.loopNo = loopNo;
        this.user = user;
        this.innings = innings;
        this.overNo = overNo;
        this.bucket = bucket;
        this.status = "PENDING";
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getMatchId() { return matchId; }
    public User getUser() { return user; }
    public int getLoopNo() { return loopNo; }
    public int getInnings() { return innings; }
    public int getOverNo() { return overNo; }
    public String getBucket() { return bucket; }
    public Integer getActualRuns() { return actualRuns; }
    public void setActualRuns(Integer actualRuns) { this.actualRuns = actualRuns; }
    public Integer getPointsAwarded() { return pointsAwarded; }
    public void setPointsAwarded(Integer pointsAwarded) { this.pointsAwarded = pointsAwarded; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getScoredAt() { return scoredAt; }
    public void setScoredAt(Instant scoredAt) { this.scoredAt = scoredAt; }
}
