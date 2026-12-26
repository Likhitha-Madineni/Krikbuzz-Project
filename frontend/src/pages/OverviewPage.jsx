import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { matchApi } from '../services/api';
import BallFeed from '../components/BallFeed';
import Scoreboard from '../components/Scoreboard';
import TeamCrest from '../components/TeamCrest';
import WatchLive from '../components/WatchLive';
import { ScoreboardSkeleton } from './LiveMatchPage';

export default function OverviewPage() {
  const [matches, setMatches] = useState([]);
  const [demoBoard, setDemoBoard] = useState(null);
  const [recentBalls, setRecentBalls] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      try {
        const [matchData, ballsData, lbData] = await Promise.all([
          matchApi.list(),
          matchApi.ballsSince('demo', 0).catch(() => ({ balls: [], scoreboard: null })),
          matchApi.leaderboard('demo').catch(() => ({ leaderboard: [] })),
        ]);
        if (!active) return;
        setError('');
        setMatches(matchData.matches || []);
        setDemoBoard(ballsData.scoreboard || null);
        const list = Array.isArray(ballsData.balls) ? ballsData.balls : [];
        setRecentBalls([...list].sort((a, b) => b.seq - a.seq).slice(0, 5));
        setLeaderboard((lbData.leaderboard || []).slice(0, 5));
      } catch {
        if (active) setError('Live scores did not load. We keep trying in the background.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    const timer = setInterval(() => {
      if (!document.hidden) loadDashboard();
    }, 6000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const featured = matches.find((m) => m.id === 'demo') || matches[0];
  const statusLabel = { LIVE: 'Live', UPCOMING: 'Not started', COMPLETED: 'Finished' };

  return (
    <>
      {error && <p role="alert" className="bg-orange-soft py-3 font-semibold text-orange-ink"><span className="wrap block">{error}</span></p>}

      {demoBoard && (
        <Scoreboard scoreboard={demoBoard} wsStatus="live" latestBall={recentBalls[0]}>
          <Link to={`/match/${featured?.id || 'demo'}`} className="kb-btn-primary">Open live match</Link>
          <Link to="/match/demo?tab=predict" className="kb-btn-secondary">Predict the next over</Link>
          <Link to="/match/demo?tab=ask" className="kb-btn-secondary">Ask the match</Link>
        </Scoreboard>
      )}
      {!demoBoard && loading && <ScoreboardSkeleton />}

      <div className="wrap py-10 lg:py-14">
        <p className="label !text-orange-ink">Match day</p>
        <h2 className="headline mt-1 text-[2.5rem] leading-none sm:text-6xl">What just happened.</h2>

        <div className="mt-7 grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="min-w-0" aria-label="Recent deliveries">
            <h3 className="label mb-4 border-b border-line pb-2">Latest balls</h3>
            {loading && recentBalls.length === 0
              ? <div className="space-y-3">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-12" />)}</div>
              : <BallFeed balls={recentBalls} />}
          </section>

          <div className="min-w-0 space-y-9">
            <section aria-label="All matches">
              <h3 className="label border-b border-line pb-2">All matches</h3>
              {loading && matches.length === 0 && <div className="skeleton mt-3 h-32" />}
              {!loading && matches.length === 0 && <p className="py-4 text-ink-2">Matches show up here when they are scheduled.</p>}
              <ul>
                {matches.map((m) => (
                  <li key={m.id} className="border-b border-line">
                    <Link to={`/match/${m.id}`} className="-mx-2 flex items-center justify-between gap-4 px-2 py-4 transition-colors hover:bg-paper-deep">
                      <span className="min-w-0">
                        <span className="flex items-center gap-3">
                          <TeamCrest code={m.teamAShort} name={m.teamA} size="sm" />
                          <span className="text-sm text-ink-2">vs</span>
                          <TeamCrest code={m.teamBShort} name={m.teamB} size="sm" />
                          <span className="sr-only">{m.teamA} against {m.teamB}</span>
                        </span>
                        <span className="mt-1.5 block truncate text-sm text-ink-2">{m.venue}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        {m.status !== 'UPCOMING' && <span className="figure block text-3xl">{m.totalRuns}/{m.wickets}</span>}
                        <span className={`text-sm font-semibold ${m.status === 'LIVE' ? 'text-orange-ink' : 'text-ink-2'}`}>{statusLabel[m.status] || m.status}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <WatchLive />

            <section aria-label="Top predictors">
              <div className="flex items-end justify-between border-b border-line pb-2">
                <h3 className="label">Top predictors</h3>
                <Link to="/match/demo?tab=predict" className="kb-link -my-3 inline-flex min-h-[44px] items-center text-sm">See all</Link>
              </div>
              {leaderboard.length === 0 ? (
                <p className="py-4 text-ink-2">Nobody has scored yet. The next over is open.</p>
              ) : (
                <ol>
                  {leaderboard.map((e) => (
                    <li key={e.userId} className="flex items-center gap-4 border-b border-line py-3">
                      <span className="figure w-7 text-2xl">{e.rank}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{e.userName}</span>
                      <span className="font-bold tabular-nums">{e.totalPoints} points</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
