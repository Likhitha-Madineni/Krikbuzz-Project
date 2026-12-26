import { useEffect, useState } from 'react';
import { matchApi } from '../services/api';

/**
 * The demo match restarts seconds after it ends, so its result would vanish almost at once.
 * This keeps the previous result on screen, read from the final ball of the previous match.
 */
export default function LastResult({ scoreboard }) {
  const { matchId, loopCount, matchResult } = scoreboard;
  const [last, setLast] = useState(null);

  // Whoever watches the finish already has the result, so it carries over without a gap
  useEffect(() => {
    if (matchResult) setLast(scoreboard);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchResult]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const current = await matchApi.ballsSince(matchId, 0);
      const firstSeq = current.balls[0]?.seq ?? current.lastSeq + 1;
      if (firstSeq < 3) return;
      // Asking from just before this match started also returns the last ball of the one before
      const { balls } = await matchApi.ballsSince(matchId, firstSeq - 2);
      const finalBall = balls.find((ball) => ball.seq === firstSeq - 1);
      if (active) setLast(finalBall?.scoreboard?.matchResult ? finalBall.scoreboard : null);
    };
    load().catch(() => {});
    return () => { active = false; };
  }, [matchId, loopCount]);

  // While a result is the headline, there is no need to repeat it here
  if (!last || matchResult) return null;

  return (
    <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 bg-coal-2 px-4 py-3">
      <span className="label">Last match</span>
      <strong className="text-lg font-bold text-ice">{last.matchResult}</strong>
      <span className="text-sm text-on-coal-2">
        {last.bowlingTeam} {last.targetRuns - 1} · {last.battingTeam} {last.totalRuns}/{last.wickets}
      </span>
    </p>
  );
}
