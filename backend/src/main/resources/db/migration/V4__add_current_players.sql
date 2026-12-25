-- Flyway Migration V4: who is on strike, at the other end and bowling for the next ball.
-- Null when nothing is recorded: before a match has any players, or once an innings is over.
ALTER TABLE matches
    ADD COLUMN current_striker     VARCHAR(100),
    ADD COLUMN current_non_striker VARCHAR(100),
    ADD COLUMN current_bowler      VARCHAR(100);
