-- Krikbuzz Live - Normalized PostgreSQL Schema
-- Flyway Migration V1

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL DEFAULT 'FAN' CHECK (role IN ('FAN', 'ADMIN')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE matches (
    id                  VARCHAR(64)  PRIMARY KEY,
    title               VARCHAR(160) NOT NULL,
    team_a              VARCHAR(80)  NOT NULL,
    team_b              VARCHAR(80)  NOT NULL,
    team_a_short        VARCHAR(10)  NOT NULL,
    team_b_short        VARCHAR(10)  NOT NULL,
    venue               VARCHAR(160) NOT NULL,
    format              VARCHAR(20)  NOT NULL DEFAULT 'T20',
    total_overs         INT          NOT NULL DEFAULT 20,
    status              VARCHAR(20)  NOT NULL DEFAULT 'LIVE' CHECK (status IN ('UPCOMING', 'LIVE', 'COMPLETED')),
    current_innings     INT          NOT NULL DEFAULT 1,
    batting_team        VARCHAR(80)  NOT NULL,
    bowling_team        VARCHAR(80)  NOT NULL,
    target_runs         INT,
    last_seq            INT          NOT NULL DEFAULT 0,
    simulator_running   BOOLEAN      NOT NULL DEFAULT TRUE,
    loop_count          INT          NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE balls (
    id              BIGSERIAL PRIMARY KEY,
    match_id        VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    seq             INT          NOT NULL,
    innings         INT          NOT NULL CHECK (innings IN (1, 2)),
    over_no         INT          NOT NULL CHECK (over_no >= 1),
    ball_in_over    INT          NOT NULL CHECK (ball_in_over >= 0 AND ball_in_over <= 6),
    runs_off_bat    INT          NOT NULL DEFAULT 0 CHECK (runs_off_bat >= 0 AND runs_off_bat <= 6),
    extras_runs     INT          NOT NULL DEFAULT 0 CHECK (extras_runs >= 0),
    total_runs      INT          NOT NULL DEFAULT 0 CHECK (total_runs >= 0),
    extra_type      VARCHAR(16)  NOT NULL DEFAULT 'NONE' CHECK (extra_type IN ('NONE', 'WIDE', 'NO_BALL', 'BYE', 'LEG_BYE')),
    is_legal        BOOLEAN      NOT NULL DEFAULT TRUE,
    is_wicket       BOOLEAN      NOT NULL DEFAULT FALSE,
    wicket_type     VARCHAR(40),
    batter          VARCHAR(100) NOT NULL,
    non_striker     VARCHAR(100) NOT NULL,
    bowler          VARCHAR(100) NOT NULL,
    event_summary   VARCHAR(200) NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_balls_match_seq UNIQUE (match_id, seq)
);

CREATE INDEX idx_balls_match_seq ON balls (match_id, seq ASC);
CREATE INDEX idx_balls_match_innings_over ON balls (match_id, innings, over_no);

CREATE TABLE ai_commentary (
    id              BIGSERIAL PRIMARY KEY,
    ball_id         BIGINT       NOT NULL UNIQUE REFERENCES balls(id) ON DELETE CASCADE,
    match_id        VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    seq             INT          NOT NULL,
    commentary_text TEXT         NOT NULL,
    source          VARCHAR(32)  NOT NULL DEFAULT 'gemini',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ai_commentary_match_seq UNIQUE (match_id, seq)
);

CREATE INDEX idx_ai_commentary_match_seq ON ai_commentary (match_id, seq DESC);

CREATE TABLE predictions (
    id              BIGSERIAL PRIMARY KEY,
    match_id        VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id         BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    innings         INT          NOT NULL CHECK (innings IN (1, 2)),
    over_no         INT          NOT NULL CHECK (over_no >= 1),
    bucket          VARCHAR(16)  NOT NULL CHECK (bucket IN ('0-5', '6-10', '11+')),
    actual_runs     INT,
    points_awarded  INT,
    status          VARCHAR(16)  NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SCORED')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    scored_at       TIMESTAMPTZ,
    CONSTRAINT uq_predictions_user_over UNIQUE (match_id, user_id, innings, over_no)
);

CREATE INDEX idx_predictions_match_status ON predictions (match_id, innings, over_no, status);
CREATE INDEX idx_predictions_match_user ON predictions (match_id, user_id);

CREATE TABLE chat_messages (
    id                  BIGSERIAL PRIMARY KEY,
    match_id            VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id             BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text                VARCHAR(500) NOT NULL,
    moderated_status    VARCHAR(24)  NOT NULL DEFAULT 'APPROVED' CHECK (moderated_status IN ('APPROVED')),
    moderation_source   VARCHAR(32)  NOT NULL DEFAULT 'gemini',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_match_created ON chat_messages (match_id, created_at DESC);

CREATE TABLE innings_summaries (
    id              BIGSERIAL PRIMARY KEY,
    match_id        VARCHAR(64)  NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings         INT          NOT NULL CHECK (innings IN (1, 2)),
    batting_team    VARCHAR(80)  NOT NULL,
    total_runs      INT          NOT NULL,
    wickets         INT          NOT NULL,
    overs_display   VARCHAR(16)  NOT NULL,
    summary_text    TEXT         NOT NULL,
    highlight_1     TEXT         NOT NULL,
    highlight_2     TEXT         NOT NULL,
    highlight_3     TEXT         NOT NULL,
    source          VARCHAR(32)  NOT NULL DEFAULT 'gemini',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_innings_summary UNIQUE (match_id, innings)
);

-- Seed always-live demo match (id = 'demo')
INSERT INTO matches (
    id, title, team_a, team_b, team_a_short, team_b_short,
    venue, format, total_overs, status, current_innings,
    batting_team, bowling_team, last_seq, simulator_running, loop_count
) VALUES (
    'demo',
    'India vs Australia · T20 Live Thriller',
    'India',
    'Australia',
    'IND',
    'AUS',
    'Wankhede Stadium, Mumbai',
    'T20',
    5,
    'LIVE',
    1,
    'India',
    'Australia',
    0,
    TRUE,
    1
) ON CONFLICT (id) DO NOTHING;

-- Secondary upcoming match for a realistic match centre overview
INSERT INTO matches (
    id, title, team_a, team_b, team_a_short, team_b_short,
    venue, format, total_overs, status, current_innings,
    batting_team, bowling_team, last_seq, simulator_running, loop_count
) VALUES (
    'eng-vs-sa',
    'England vs South Africa · Night Clash',
    'England',
    'South Africa',
    'ENG',
    'RSA',
    'Lord''s Cricket Ground, London',
    'T20',
    20,
    'UPCOMING',
    1,
    'England',
    'South Africa',
    0,
    FALSE,
    1
) ON CONFLICT (id) DO NOTHING;
