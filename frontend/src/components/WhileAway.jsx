import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { describeBadge, getBallBadgeClasses, getBallLabel, plural } from '../utils/formatters';

const MIN_BALLS = 3; // fewer than this is not worth interrupting for
const QUIET_MS = 500; // the replay is over when no more balls arrive for this long
const GIVE_UP_MS = 8000; // nothing arrives while a match is paused or finished

const storageKey = (matchId) => `krikbuzz_last_seen_${matchId}`;

function readLastSeen(matchId) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(matchId)));
  } catch {
    return null;
  }
}

function summarise(missed, isNewMatch, scoreboard) {
  const inOrder = [...missed].reverse();
  const count = (test) => missed.filter(test).length;
  return {
    isNewMatch,
    badges: inOrder.map((ball) => ({ seq: ball.seq, label: getBallLabel(ball) })),
    balls: missed.length,
    runs: missed.reduce((sum, ball) => sum + ball.totalRuns, 0),
    fours: count((ball) => ball.runsOffBat === 4),
    sixes: count((ball) => ball.runsOffBat === 6),
    out: inOrder.filter((ball) => ball.isWicket).map((ball) => ball.batter),
    score: `${scoreboard.battingTeam} ${scoreboard.totalRuns}/${scoreboard.wickets} after ${scoreboard.overs} overs`,
  };
}

/**
 * Tells a returning fan what they missed. The server replays every missed ball after a reconnect;
 * this turns that replay into one glance. It covers lost network, a hidden tab, a locked phone
 * and coming back to the page later.
 */
export default function WhileAway({ matchId, balls, scoreboard, wsStatus }) {
  const [summary, setSummary] = useState(null);
  const [isVisible, setIsVisible] = useState(() => !document.hidden);
  const [isCaughtUp, setIsCaughtUp] = useState(false);
  const latest = useRef({ balls, scoreboard });
  latest.current = { balls, scoreboard };

  const isWatching = isVisible && wsStatus === 'live';

  useEffect(() => {
    const update = () => setIsVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  // On every return, compare with the last ball this fan saw
  useEffect(() => {
    setIsCaughtUp(false);
    if (!isWatching) return undefined;

    const newestSeq = () => latest.current.balls[0]?.seq ?? 0;
    const seen = readLastSeen(matchId);
    const seqOnReturn = newestSeq();
    const finish = (upToSeq) => {
      const { balls: now, scoreboard: board } = latest.current;
      if (seen && board) {
        const missed = now.filter((ball) => ball.seq > seen.seq && ball.seq <= upToSeq);
        const isNewMatch = board.loopCount > seen.loop;
        // Balls of a finished match are no longer on the page, so go by the ball numbers there
        const count = isNewMatch ? upToSeq - seen.seq : missed.length;
        if (count >= MIN_BALLS) setSummary(summarise(missed, isNewMatch, board));
      }
      setIsCaughtUp(true);
    };

    // A hidden tab or a fresh page load already has the missed balls
    if (!seen || seqOnReturn > seen.seq) {
      finish(seqOnReturn);
      return undefined;
    }

    // After a lost connection the server replays them now: wait until they stop arriving
    const startedAt = Date.now();
    let previous = seqOnReturn;
    let changedAt = null;
    const timer = setInterval(() => {
      const newest = newestSeq();
      if (newest !== previous) {
        previous = newest;
        changedAt = Date.now();
      }
      const isQuiet = changedAt && Date.now() - changedAt >= QUIET_MS;
      if (isQuiet || Date.now() - startedAt > GIVE_UP_MS) {
        clearInterval(timer);
        finish(newest);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [isWatching, matchId]);

  const lastSeq = balls[0]?.seq;
  const loop = scoreboard?.loopCount;
  useEffect(() => {
    if (!isCaughtUp || !lastSeq) return;
    try {
      localStorage.setItem(storageKey(matchId), JSON.stringify({ seq: lastSeq, loop }));
    } catch {
      // Storage unavailable: the summary is skipped, nothing else depends on it
    }
  }, [isCaughtUp, lastSeq, loop, matchId]);

  if (!summary) return null;

  const boundaries = [
    summary.sixes > 0 && `${summary.sixes} ${summary.sixes === 1 ? 'six' : 'sixes'}`,
    summary.fours > 0 && plural(summary.fours, 'four'),
  ].filter(Boolean).join(' and ');

  return (
    <aside
      role="status"
      aria-label="While you were away"
      className="fixed left-4 right-4 top-[84px] z-50 animate-rise rounded-[3px] border-t-4 border-orange bg-paper p-5 text-ink shadow-[0_12px_32px_rgb(21_23_25/0.35)] sm:left-auto sm:w-[400px] lg:right-8"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="headline text-2xl">{summary.isNewMatch ? 'A new match has started' : 'While you were away'}</h2>
          <p className="mt-1 text-lg font-bold">
            {summary.isNewMatch
              ? 'The match you were watching has finished.'
              : `You missed ${plural(summary.balls, 'ball')}: ${plural(summary.runs, 'run')}${summary.out.length > 0 ? `, ${plural(summary.out.length, 'wicket')}` : ''}`}
          </p>
        </div>
        <button type="button" onClick={() => setSummary(null)} className="-mr-3 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center text-ink-2 hover:text-ink" aria-label="Close">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <ol className="mt-3 flex max-h-[84px] flex-wrap gap-1.5 overflow-y-auto" tabIndex={0} aria-label={summary.isNewMatch ? 'Balls so far in the new match' : 'Balls you missed'}>
        {summary.badges.map(({ seq, label }) => (
          <li key={seq} className={`figure flex h-9 min-w-[36px] items-center justify-center px-1 text-lg ${getBallBadgeClasses(label)}`}>
            <span aria-hidden="true" className="pt-0.5">{label}</span>
            <span className="sr-only">{describeBadge(label)}</span>
          </li>
        ))}
      </ol>

      {summary.out.length > 0 && <p className="mt-3"><strong className="font-bold text-red">Out:</strong> {summary.out.join(', ')}</p>}
      {boundaries && <p className={summary.out.length > 0 ? 'mt-1' : 'mt-3'}><strong className="font-bold text-ice-ink">Boundaries:</strong> {boundaries}</p>}
      <p className="mt-3 border-t border-line pt-3 text-sm text-ink-2">{summary.score}</p>
    </aside>
  );
}
