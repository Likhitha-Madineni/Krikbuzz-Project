package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "innings_summaries",
    uniqueConstraints = @UniqueConstraint(name = "uq_innings_summary", columnNames = {"match_id", "innings"})
)
public class InningsSummary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(nullable = false)
    private int innings;

    @Column(name = "batting_team", nullable = false, length = 80)
    private String battingTeam;

    @Column(name = "total_runs", nullable = false)
    private int totalRuns;

    @Column(nullable = false)
    private int wickets;

    @Column(name = "overs_display", nullable = false, length = 16)
    private String oversDisplay;

    @Column(name = "summary_text", nullable = false, columnDefinition = "TEXT")
    private String summaryText;

    @Column(name = "highlight_1", nullable = false, columnDefinition = "TEXT")
    private String highlight1;

    @Column(name = "highlight_2", nullable = false, columnDefinition = "TEXT")
    private String highlight2;

    @Column(name = "highlight_3", nullable = false, columnDefinition = "TEXT")
    private String highlight3;

    @Column(nullable = false, length = 32)
    private String source = "gemini";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public InningsSummary() {}

    public InningsSummary(
        String matchId, int innings, String battingTeam,
        int totalRuns, int wickets, String oversDisplay,
        String summaryText, String highlight1, String highlight2, String highlight3, String source
    ) {
        this.matchId = matchId;
        this.innings = innings;
        this.battingTeam = battingTeam;
        this.totalRuns = totalRuns;
        this.wickets = wickets;
        this.oversDisplay = oversDisplay;
        this.summaryText = summaryText;
        this.highlight1 = highlight1;
        this.highlight2 = highlight2;
        this.highlight3 = highlight3;
        this.source = source;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getMatchId() { return matchId; }
    public int getInnings() { return innings; }
    public String getBattingTeam() { return battingTeam; }
    public int getTotalRuns() { return totalRuns; }
    public int getWickets() { return wickets; }
    public String getOversDisplay() { return oversDisplay; }
    public String getSummaryText() { return summaryText; }
    public String getHighlight1() { return highlight1; }
    public String getHighlight2() { return highlight2; }
    public String getHighlight3() { return highlight3; }
    public String getSource() { return source; }
    public Instant getCreatedAt() { return createdAt; }
}
