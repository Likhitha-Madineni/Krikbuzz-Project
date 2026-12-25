import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowRight, Award, Bot, Crown, MessageSquare,
  Radio, Sparkles, Target,
} from 'lucide-react';
import { matchApi } from '../services/api';
import { getBallBadgeClasses, getBallLabel } from '../utils/formatters';
import TeamCrest from '../components/TeamCrest';
import UserAvatar from '../components/UserAvatar';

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
        if (active) setError('Unable to load live scores right now. We’ll keep trying automatically.');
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
  const latestCommented = recentBalls.find((b) => b.commentary) || recentBalls[0];

  return (
    <div className="mx-auto max-w-[1400px] space-y-7 px-4 py-6 sm:px-6 sm:py-8">
      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Featured Live Match Broadcast Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-700/80 shadow-card">
        <img
          src="/stadium-hero.jpg"
          alt="Cricket stadium at night"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian-950 via-obsidian-950/88 to-obsidian-950/60" />

        <div className="relative z-10 grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center lg:p-10">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="kb-pill-live">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse-live" />
                {featured?.status || 'LIVE'} NOW
              </span>
              <span className="rounded-full border border-white/15 bg-obsidian-950/60 px-3 py-1 text-[11px] font-medium text-slate-300 backdrop-blur-sm">
                {featured ? `${featured.format} · ${featured.venue}` : 'Wankhede Stadium, Mumbai'}
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {featured?.title || 'India vs Australia · T20 Live Thriller'}
            </h1>

            {loading && !demoBoard ? (
              <div className="mt-6 h-20 w-72 animate-pulse rounded-2xl bg-white/10" />
            ) : (
              <div className="mt-6 flex flex-wrap items-center gap-5 sm:gap-7">
                <div className="flex items-center gap-3.5">
                  <TeamCrest name={demoBoard?.battingTeam || featured?.battingTeam || 'India'} size="lg" active />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      {demoBoard?.battingTeam || featured?.battingTeam || 'India'} · Batting
                    </div>
                    <div className="font-display text-4xl font-bold text-white tabular-nums sm:text-5xl">
                      {demoBoard ? `${demoBoard.totalRuns}/${demoBoard.wickets}` : `${featured?.totalRuns ?? 0}/${featured?.wickets ?? 0}`}
                    </div>
                    <div className="text-xs font-semibold text-slate-300 tabular-nums">
                      Overs {demoBoard?.overs ?? featured?.overs ?? '0.0'} / {demoBoard?.totalOvers ?? featured?.totalOvers ?? 5} · CRR{' '}
                      <span className="text-emerald-300">{Number(demoBoard?.runRate ?? featured?.runRate ?? 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div className="hidden h-14 w-px bg-white/15 sm:block" />

                <div className="flex items-center gap-3 opacity-85">
                  <TeamCrest name={demoBoard?.bowlingTeam || featured?.bowlingTeam || 'Australia'} size="md" />
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Bowling</div>
                    <div className="font-display text-lg font-bold text-slate-100">
                      {demoBoard?.bowlingTeam || featured?.bowlingTeam || 'Australia'}
                    </div>
                    {demoBoard?.targetRuns != null && (
                      <div className="text-xs text-amber-300">Target {demoBoard.targetRuns}</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Recent ball pills */}
            {demoBoard?.recentBalls?.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Activity className="h-3.5 w-3.5 text-emerald-400" /> Recent:
                </span>
                {demoBoard.recentBalls.slice(-8).map((bg, i) => (
                  <span
                    key={`${i}-${bg}`}
                    className={`inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-full border px-1.5 text-[11px] font-bold ${getBallBadgeClasses(bg)}`}
                  >
                    {bg}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/match/demo" className="kb-btn-primary px-6">
                <Radio className="h-4 w-4" />
                Open Live Match Centre
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/match/demo?tab=predict" className="kb-btn-secondary border-white/15 bg-obsidian-950/60 backdrop-blur-sm">
                <Target className="h-4 w-4 text-emerald-400" />
                Predict Next Over
              </Link>
            </div>
          </div>

          {/* Right Live AI Commentary Snapshot */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-obsidian-950/80 p-5 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Latest AI Commentary
                </span>
                {latestCommented && (
                  <span className="rounded-md bg-obsidian-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    Ov {latestCommented.overNotation} · #{latestCommented.seq}
                  </span>
                )}
              </div>

              {latestCommented ? (
                <div className="mt-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-xl border px-2 font-display text-sm font-bold ${getBallBadgeClasses(getBallLabel(latestCommented))}`}>
                      {getBallLabel(latestCommented)}
                    </span>
                    <div className="text-xs">
                      <div className="font-bold text-white">
                        {latestCommented.bowler} to {latestCommented.batter}
                      </div>
                      <div className="text-emerald-300">{latestCommented.eventSummary}</div>
                    </div>
                  </div>
                  <p className="mt-3 rounded-xl border border-slate-800/80 bg-obsidian-900/90 p-3 text-xs leading-relaxed text-slate-200">
                    {latestCommented.commentary || 'AI commentary generating asynchronously for the latest delivery…'}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  Commentary will appear here as soon as the next ball is bowled.
                </p>
              )}

              {/* Next Prediction Window preview */}
              <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Next Prediction Window</div>
                  <div className="mt-0.5 font-semibold text-white">
                    {demoBoard && demoBoard.nextPredictableOver <= demoBoard.totalOvers
                      ? `Innings ${demoBoard.currentInnings} · Over ${demoBoard.nextPredictableOver}`
                      : 'Opens next innings'}
                  </div>
                </div>
                <Link to="/match/demo?tab=predict" className="text-xs font-bold text-emerald-300 hover:underline">
                  Play →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 3-Column Overview Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Deliveries + Matches */}
        <div className="space-y-6 lg:col-span-8">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">All Matches</h2>
              <span className="text-xs text-slate-400">{matches.length} available</span>
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[1, 2].map((i) => <div key={i} className="kb-card h-40 animate-pulse" />)}
              </div>
            ) : matches.length === 0 ? (
              <div className="kb-card p-8 text-center">
                <Radio className="mx-auto h-7 w-7 text-slate-600" />
                <p className="mt-2 text-sm font-semibold text-white">No live matches loaded</p>
                <p className="mt-1 text-xs text-slate-400">
                  Live matches will show up here automatically.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {matches.map((m) => (
                  <Link key={m.id} to={`/match/${m.id}`} className="kb-card-hover group flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={m.status === 'LIVE' ? 'kb-pill-live' : 'rounded-full border border-slate-700 bg-obsidian-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300'}>
                          {m.status === 'LIVE' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-live" />}
                          {m.status}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">{m.format} · {m.totalOvers} ov</span>
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-white group-hover:text-emerald-300">
                        {m.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">{m.venue}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
                      <div className="flex items-center gap-2.5">
                        <TeamCrest code={m.teamAShort} name={m.teamA} size="sm" />
                        <div>
                          <div className="font-display text-xl font-bold text-white tabular-nums">
                            {m.totalRuns}/{m.wickets}{' '}
                            <span className="text-xs font-medium text-slate-400">({m.overs})</span>
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                        Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Recent Deliveries Live Feed Preview */}
          <section className="kb-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">Recent Deliveries</h2>
              <Link to="/match/demo" className="text-xs font-semibold text-emerald-400 hover:underline">
                Full timeline →
              </Link>
            </div>
            {recentBalls.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No deliveries recorded yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-800/70">
                {recentBalls.map((b) => {
                  const bg = getBallLabel(b);
                  return (
                    <div key={b.seq} className="flex items-center gap-3 py-2.5 text-xs">
                      <span className={`inline-flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-lg border px-1.5 font-display text-xs font-bold ${getBallBadgeClasses(bg)}`}>
                        {bg}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400">{b.overNotation}</span>
                          <span className="truncate font-semibold text-white">{b.eventSummary}</span>
                        </div>
                        {b.commentary && (
                          <p className="truncate text-[11px] text-slate-400">{b.commentary}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Leaderboard Preview & Quick Actions */}
        <div className="space-y-6 lg:col-span-4">
          <section className="kb-card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-400" />
                <h2 className="font-display text-base font-bold text-white">Top Predictors</h2>
              </div>
              <Link to="/match/demo?tab=predict" className="text-xs font-semibold text-emerald-400 hover:underline">
                View all →
              </Link>
            </div>
            {leaderboard.length === 0 ? (
              <p className="mt-4 rounded-xl bg-obsidian-950/70 p-4 text-center text-xs text-slate-400">
                No scored predictions yet. Be the first on top!
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {leaderboard.map((e) => (
                  <div key={e.userId} className="kb-panel flex items-center justify-between px-3 py-2.5 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                        e.rank === 1 ? 'bg-amber-400 text-obsidian-950' : 'bg-obsidian-800 text-slate-300'
                      }`}>
                        {e.rank === 1 ? <Crown className="h-3 w-3" /> : e.rank}
                      </span>
                      <UserAvatar name={e.userName} size="xs" />
                      <span className="font-semibold text-white">{e.userName}</span>
                    </div>
                    <span className="font-display font-bold text-emerald-400 tabular-nums">{e.totalPoints} pts</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Quick Navigation Cards */}
          <div className="grid grid-cols-1 gap-3">
            {[
              { to: '/match/demo?tab=ask', icon: Bot, title: 'Ask the Match AI', desc: 'Get instant answers about the live match', color: 'text-emerald-400 bg-emerald-500/15' },
              { to: '/match/demo?tab=predict', icon: Target, title: 'Over Predictions', desc: 'Lock 0–5, 6–10 or 11+ before each over', color: 'text-amber-400 bg-amber-500/15' },
              { to: '/match/demo?tab=chat', icon: MessageSquare, title: 'Moderated Fan Chat', desc: 'Real-time banter protected by AI moderation', color: 'text-sky-400 bg-sky-500/15' },
            ].map((item) => (
              <Link key={item.title} to={item.to} className="kb-card-hover group flex items-center gap-3.5 p-4">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                  <item.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-bold text-white group-hover:text-emerald-300">{item.title}</div>
                  <div className="text-[11px] text-slate-400">{item.desc}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-400" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
