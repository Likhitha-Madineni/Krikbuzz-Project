-- Flyway Migration V3: seq no longer restarts when the demo match loops.
-- Each ball records which run of the match it belongs to, so the previous run can be kept
-- for viewers who reconnect across a restart.
ALTER TABLE balls ADD COLUMN loop_no INT NOT NULL DEFAULT 1;

UPDATE balls b SET loop_no = m.loop_count FROM matches m WHERE m.id = b.match_id;

CREATE INDEX idx_balls_match_loop_seq ON balls (match_id, loop_no, seq);
