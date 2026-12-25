-- Flyway Migration V5: the demo match restarts every few minutes. Predictions now belong to one run of the match,
-- so points stay on the leaderboard and fans can predict the same over again in the next run.
ALTER TABLE predictions ADD COLUMN loop_no INT NOT NULL DEFAULT 1;

UPDATE predictions p SET loop_no = m.loop_count FROM matches m WHERE m.id = p.match_id;

ALTER TABLE predictions DROP CONSTRAINT uq_predictions_user_over;
ALTER TABLE predictions ADD CONSTRAINT uq_predictions_user_over UNIQUE (match_id, loop_no, user_id, innings, over_no);
