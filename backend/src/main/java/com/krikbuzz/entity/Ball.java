package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "balls",
    uniqueConstraints = @UniqueConstraint(name = "uq_balls_match_seq", columnNames = {"match_id", "seq"})
)
public class Ball {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(nullable = false)
    private int seq;

    // Which run of the match this ball belongs to (see Match.loopCount)
    @Column(name = "loop_no", nullable = false)
    private int loopNo = 1;

    @Column(nullable = false)
    private int innings;

    @Column(name = "over_no", nullable = false)
    private int overNo;

    @Column(name = "ball_in_over", nullable = false)
    private int ballInOver;

    @Column(name = "runs_off_bat", nullable = false)
    private int runsOffBat;

    @Column(name = "extras_runs", nullable = false)
    private int extrasRuns;

    @Column(name = "total_runs", nullable = false)
    private int totalRuns;

    @Column(name = "extra_type", nullable = false, length = 16)
    private String extraType = "NONE";

    @Column(name = "is_legal", nullable = false)
    private boolean legal = true;

    @Column(name = "is_wicket", nullable = false)
    private boolean wicket = false;

    @Column(name = "wicket_type", length = 40)
    private String wicketType;

    @Column(nullable = false, length = 100)
    private String batter;

    @Column(name = "non_striker", nullable = false, length = 100)
    private String nonStriker;

    @Column(nullable = false, length = 100)
    private String bowler;

    @Column(name = "event_summary", nullable = false, length = 200)
    private String eventSummary;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Ball() {}

    public Long getId() { return id; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public int getSeq() { return seq; }
    public void setSeq(int seq) { this.seq = seq; }
    public int getLoopNo() { return loopNo; }
    public void setLoopNo(int loopNo) { this.loopNo = loopNo; }
    public int getInnings() { return innings; }
    public void setInnings(int innings) { this.innings = innings; }
    public int getOverNo() { return overNo; }
    public void setOverNo(int overNo) { this.overNo = overNo; }
    public int getBallInOver() { return ballInOver; }
    public void setBallInOver(int ballInOver) { this.ballInOver = ballInOver; }
    public int getRunsOffBat() { return runsOffBat; }
    public void setRunsOffBat(int runsOffBat) { this.runsOffBat = runsOffBat; }
    public int getExtrasRuns() { return extrasRuns; }
    public void setExtrasRuns(int extrasRuns) { this.extrasRuns = extrasRuns; }
    public int getTotalRuns() { return totalRuns; }
    public void setTotalRuns(int totalRuns) { this.totalRuns = totalRuns; }
    public String getExtraType() { return extraType; }
    public void setExtraType(String extraType) { this.extraType = extraType; }
    public boolean isLegal() { return legal; }
    public void setLegal(boolean legal) { this.legal = legal; }
    public boolean isWicket() { return wicket; }
    public void setWicket(boolean wicket) { this.wicket = wicket; }
    public String getWicketType() { return wicketType; }
    public void setWicketType(String wicketType) { this.wicketType = wicketType; }
    public String getBatter() { return batter; }
    public void setBatter(String batter) { this.batter = batter; }
    public String getNonStriker() { return nonStriker; }
    public void setNonStriker(String nonStriker) { this.nonStriker = nonStriker; }
    public String getBowler() { return bowler; }
    public void setBowler(String bowler) { this.bowler = bowler; }
    public String getEventSummary() { return eventSummary; }
    public void setEventSummary(String eventSummary) { this.eventSummary = eventSummary; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public String getOverNotation() {
        if (legal && ballInOver == 6) {
            return overNo + ".0";
        }
        return (overNo - 1) + "." + ballInOver;
    }
}
