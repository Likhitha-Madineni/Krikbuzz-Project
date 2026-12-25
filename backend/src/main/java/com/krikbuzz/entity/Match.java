package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "matches")
public class Match {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(name = "team_a", nullable = false, length = 80)
    private String teamA;

    @Column(name = "team_b", nullable = false, length = 80)
    private String teamB;

    @Column(name = "team_a_short", nullable = false, length = 10)
    private String teamAShort;

    @Column(name = "team_b_short", nullable = false, length = 10)
    private String teamBShort;

    @Column(nullable = false, length = 160)
    private String venue;

    @Column(nullable = false, length = 20)
    private String format = "T20";

    @Column(name = "total_overs", nullable = false)
    private int totalOvers = 5;

    @Column(nullable = false, length = 20)
    private String status = "LIVE";

    @Column(name = "current_innings", nullable = false)
    private int currentInnings = 1;

    @Column(name = "batting_team", nullable = false, length = 80)
    private String battingTeam;

    @Column(name = "bowling_team", nullable = false, length = 80)
    private String bowlingTeam;

    @Column(name = "target_runs")
    private Integer targetRuns;

    // Players for the next ball; null when not recorded or the innings is over
    @Column(name = "current_striker", length = 100)
    private String currentStriker;

    @Column(name = "current_non_striker", length = 100)
    private String currentNonStriker;

    @Column(name = "current_bowler", length = 100)
    private String currentBowler;

    @Column(name = "last_seq", nullable = false)
    private int lastSeq = 0;

    @Column(name = "simulator_running", nullable = false)
    private boolean simulatorRunning = true;

    @Column(name = "loop_count", nullable = false)
    private int loopCount = 1;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Match() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getTeamA() { return teamA; }
    public void setTeamA(String teamA) { this.teamA = teamA; }
    public String getTeamB() { return teamB; }
    public void setTeamB(String teamB) { this.teamB = teamB; }
    public String getTeamAShort() { return teamAShort; }
    public void setTeamAShort(String teamAShort) { this.teamAShort = teamAShort; }
    public String getTeamBShort() { return teamBShort; }
    public void setTeamBShort(String teamBShort) { this.teamBShort = teamBShort; }
    public String getVenue() { return venue; }
    public void setVenue(String venue) { this.venue = venue; }
    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }
    public int getTotalOvers() { return totalOvers; }
    public void setTotalOvers(int totalOvers) { this.totalOvers = totalOvers; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getCurrentInnings() { return currentInnings; }
    public void setCurrentInnings(int currentInnings) { this.currentInnings = currentInnings; }
    public String getBattingTeam() { return battingTeam; }
    public void setBattingTeam(String battingTeam) { this.battingTeam = battingTeam; }
    public String getBowlingTeam() { return bowlingTeam; }
    public void setBowlingTeam(String bowlingTeam) { this.bowlingTeam = bowlingTeam; }
    public Integer getTargetRuns() { return targetRuns; }
    public void setTargetRuns(Integer targetRuns) { this.targetRuns = targetRuns; }
    public String getCurrentStriker() { return currentStriker; }
    public void setCurrentStriker(String currentStriker) { this.currentStriker = currentStriker; }
    public String getCurrentNonStriker() { return currentNonStriker; }
    public void setCurrentNonStriker(String currentNonStriker) { this.currentNonStriker = currentNonStriker; }
    public String getCurrentBowler() { return currentBowler; }
    public void setCurrentBowler(String currentBowler) { this.currentBowler = currentBowler; }
    public int getLastSeq() { return lastSeq; }
    public void setLastSeq(int lastSeq) { this.lastSeq = lastSeq; }
    public boolean isSimulatorRunning() { return simulatorRunning; }
    public void setSimulatorRunning(boolean simulatorRunning) { this.simulatorRunning = simulatorRunning; }
    public int getLoopCount() { return loopCount; }
    public void setLoopCount(int loopCount) { this.loopCount = loopCount; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
