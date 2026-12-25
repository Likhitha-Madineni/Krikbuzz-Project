import { useState } from 'react';
import { Activity, RefreshCw, Trophy, Wifi, WifiOff, Zap } from 'lucide-react';
import { getBallBadgeClasses } from '../utils/formatters';
import TeamCrest from './TeamCrest';

export default function Scoreboard({ scoreboard, wsStatus, isOfflineCache, replayedCount, onRefresh }) {
  const [cardTab, setCardTab] = useState('batting');

  if (!scoreboard) return null;

  const statusMeta = {
    live: { label: 'LIVE · <1s WS', dot: 'bg-emerald-400 animate-pulse-live', icon: Wifi, pill: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' },
    connecting: { label: 'Connecting…', dot: 'bg-amber-400 animate-pulse', icon: Wifi, pill: 'border-amber-500/40 bg-amber-500/15 text-amber-300' },
    reconnecting: { label: 'Replaying missed balls…', dot: 'bg-amber-400 animate-pulse', icon: RefreshCw, pill: 'border-amber-500/40 bg-amber-500/15 text-amber-300' },
    offline: { label: 'Offline cache', dot: 'bg-rose-400', icon: WifiOff, pill: 'border-rose-500/40 bg-rose-500/15 text-rose-300' },
  }[wsStatus] || { label: 'LIVE', dot: 'bg-emerald-400', icon: Wifi, pill: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' };

  const StatusIcon = statusMeta.icon;
  const maxLegal = (scoreboard.totalOvers || 5) * 6;
  const progressPct = Math.min(100, Math.round(((scoreboard.legalBalls || 0) / maxLegal) * 100));

  const strikerStats = (scoreboard.battingCard || []).find((b) => b.name === scoreboard.currentStriker);
  const nonStrikerStats = (scoreboard.battingCard || []).find((b) => b.name === scoreboard.currentNonStriker);
  const bowlerStats = (scoreboard.bowlingCard || []).find((b) => b.name === scoreboard.currentBowler);

  return (
    <section
      className="kb-card overflow-hidden border-slate-700/80"
      aria-label="Live broadcast scoreboard"
      aria-live="polite"
    >
      {/* Broadcast Hero Panel */}
      <div className="relative overflow-hidden bg-gradient-to-br from-obsidian-850 via-obsidian-900 to-obsidian-950 stadium-grid-overlay px-5 py-5 sm:px-7 sm:py-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

        {/* Top status strip */}
        <div className="relative flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${statusMeta.pill}`}>
              <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
              {statusMeta.label}
            </span>
            <span className="rounded-full border border-slate-700/80 bg-obsidian-950/70 px-2.5 py-1 text-[11px] font-medium text-slate-300">
              Innings {scoreboard.currentInnings} of 2
            </span>
            <span className="hidden rounded-full border border-slate-800 bg-obsidian-950/60 px-2.5 py-1 font-mono text-[11px] text-slate-400 sm:inline-block">
              SEQ #{scoreboard.lastSeq}
            </span>
            {replayedCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                <Zap className="h-3 w-3" /> +{replayedCount} replayed
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-obsidian-900/80 px-3 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-white"
            aria-label="Sync scoreboard"
          >
            <StatusIcon className="h-3.5 w-3.5" />
            Sync
          </button>
        </div>

        {/* Title */}
        <div className="relative mt-3 text-xs font-medium uppercase tracking-widest text-slate-400">
          {scoreboard.title}
        </div>

        {isOfflineCache && (
          <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            Offline mode — showing the last cached scorecard. Live updates will resume automatically.
          </div>
        )}

        {/* Matchup & Primary Score */}
        <div className="relative mt-4 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex items-center gap-3">
              <TeamCrest name={scoreboard.battingTeam} size="lg" active />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold uppercase tracking-wider text-emerald-400">
                    {scoreboard.battingTeam}
                  </span>
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                    Batting
                  </span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-2.5">
                  <span className="font-display text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
                    {scoreboard.totalRuns}/{scoreboard.wickets}
                  </span>
                  <span className="text-base font-semibold text-slate-300 tabular-nums sm:text-lg">
                    ({scoreboard.overs}/{scoreboard.totalOvers})
                  </span>
                </div>
              </div>
            </div>

            <div className="hidden h-12 w-px bg-slate-800 sm:block" />

            <div className="flex items-center gap-3 opacity-85">
              <TeamCrest name={scoreboard.bowlingTeam} size="md" />
              <div className="text-xs">
                <div className="font-semibold uppercase tracking-wider text-slate-400">Bowling</div>
                <div className="font-display text-base font-bold text-slate-200">{scoreboard.bowlingTeam}</div>
              </div>
            </div>
          </div>

          {/* Key Metric Tiles */}
          <div className="grid grid-cols-3 gap-2.5 sm:flex sm:flex-wrap">
            <div className="kb-panel px-4 py-2.5 text-center sm:text-left">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">CRR</div>
              <div className="font-display text-xl font-bold text-emerald-400 tabular-nums">
                {Number(scoreboard.runRate || 0).toFixed(2)}
              </div>
            </div>
            {scoreboard.targetRuns != null ? (
              <>
                <div className="kb-panel px-4 py-2.5 text-center sm:text-left">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Target</div>
                  <div className="font-display text-xl font-bold text-white tabular-nums">{scoreboard.targetRuns}</div>
                </div>
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-center sm:text-left">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">RRR</div>
                  <div className="font-display text-xl font-bold text-amber-300 tabular-nums">
                    {scoreboard.requiredRunRate != null ? Number(scoreboard.requiredRunRate).toFixed(2) : '—'}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="kb-panel px-4 py-2.5 text-center sm:text-left">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Balls Left</div>
                  <div className="font-display text-xl font-bold text-white tabular-nums">
                    {Math.max(0, maxLegal - (scoreboard.legalBalls || 0))}
                  </div>
                </div>
                <div className="kb-panel px-4 py-2.5 text-center sm:text-left">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Next Over</div>
                  <div className="font-display text-xl font-bold text-sky-300 tabular-nums">
                    {scoreboard.nextPredictableOver <= scoreboard.totalOvers ? `Ov ${scoreboard.nextPredictableOver}` : 'Done'}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Innings progress bar */}
        <div className="relative mt-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Target / Result Banner */}
        {(scoreboard.matchResult || scoreboard.runsNeeded != null) && (
          <div className="relative mt-3.5 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200">
            <Trophy className="h-4 w-4 shrink-0 text-emerald-400" />
            {scoreboard.matchResult
              ? scoreboard.matchResult
              : `${scoreboard.battingTeam} need ${scoreboard.runsNeeded} runs off ${scoreboard.ballsRemaining} balls`}
          </div>
        )}

        {/* Crease Strip — Live Batters & Bowler */}
        <div className="relative mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="kb-panel flex items-center justify-between px-3.5 py-2.5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">On Strike *</div>
              <div className="text-sm font-bold text-white">{scoreboard.currentStriker || '—'}</div>
            </div>
            <div className="text-right tabular-nums">
              <div className="font-display text-base font-bold text-white">
                {strikerStats ? `${strikerStats.runs}` : '0'}
                <span className="ml-1 text-xs font-normal text-slate-400">({strikerStats?.balls ?? 0})</span>
              </div>
              <div className="text-[10px] text-slate-400">SR {strikerStats ? Number(strikerStats.strikeRate).toFixed(0) : '0'}</div>
            </div>
          </div>

          <div className="kb-panel flex items-center justify-between px-3.5 py-2.5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Non-Striker</div>
              <div className="text-sm font-semibold text-slate-200">{scoreboard.currentNonStriker || '—'}</div>
            </div>
            <div className="text-right tabular-nums">
              <div className="font-display text-base font-bold text-slate-200">
                {nonStrikerStats ? `${nonStrikerStats.runs}` : '0'}
                <span className="ml-1 text-xs font-normal text-slate-400">({nonStrikerStats?.balls ?? 0})</span>
              </div>
              <div className="text-[10px] text-slate-400">SR {nonStrikerStats ? Number(nonStrikerStats.strikeRate).toFixed(0) : '0'}</div>
            </div>
          </div>

          <div className="kb-panel flex items-center justify-between border-sky-500/25 px-3.5 py-2.5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">Bowling</div>
              <div className="text-sm font-bold text-white">{scoreboard.currentBowler || '—'}</div>
            </div>
            <div className="text-right tabular-nums">
              <div className="font-display text-base font-bold text-sky-300">
                {bowlerStats ? `${bowlerStats.wickets}-${bowlerStats.runs}` : '0-0'}
              </div>
              <div className="text-[10px] text-slate-400">{bowlerStats?.overs ?? '0.0'} ov</div>
            </div>
          </div>
        </div>

        {/* Recent deliveries strip */}
        <div className="relative mt-4 flex items-center gap-2 overflow-x-auto pb-0.5" tabIndex={0} role="group" aria-label="Recent balls">
          <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            Recent:
          </span>
          {(scoreboard.recentBalls || []).length === 0 ? (
            <span className="text-xs text-slate-500">Waiting for first delivery…</span>
          ) : (
            scoreboard.recentBalls.map((badge, i) => (
              <span
                key={`${i}-${badge}`}
                className={`inline-flex h-8 min-w-[2rem] shrink-0 items-center justify-center rounded-full border px-2 text-xs font-bold tabular-nums transition-transform hover:scale-105 ${getBallBadgeClasses(badge)}`}
              >
                {badge}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Expandable Full Scorecard Tabs */}
      <div className="border-t border-slate-800/80 bg-obsidian-950/60 px-5 py-3.5 sm:px-7">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'batting', label: 'Batting Scorecard' },
            { id: 'bowling', label: 'Bowling Figures' },
            { id: 'overs', label: 'Over-by-Over' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCardTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                cardTab === tab.id
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-inset ring-emerald-500/35'
                  : 'text-slate-400 hover:bg-obsidian-800 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-3 overflow-x-auto">
          {cardTab === 'batting' && (
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Batter</th>
                  <th className="px-2.5 py-2.5 text-right">R</th>
                  <th className="px-2.5 py-2.5 text-right">B</th>
                  <th className="px-2.5 py-2.5 text-right">4s</th>
                  <th className="px-2.5 py-2.5 text-right">6s</th>
                  <th className="pl-2.5 py-2.5 text-right">SR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {(scoreboard.battingCard || []).length === 0 ? (
                  <tr><td colSpan={6} className="py-5 text-center text-slate-500">No deliveries bowled yet.</td></tr>
                ) : (
                  scoreboard.battingCard.map((b) => (
                    <tr key={b.name} className="transition hover:bg-obsidian-850/60">
                      <td className="py-2.5 pr-4">
                        <div className="font-semibold text-white">
                          {b.name}{' '}
                          {!b.out && <span className="ml-0.5 text-emerald-400">*</span>}
                        </div>
                        <div className="text-[11px] text-slate-500">{b.dismissal}</div>
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-display text-sm font-bold text-white">{b.runs}</td>
                      <td className="px-2.5 py-2.5 text-right text-slate-300">{b.balls}</td>
                      <td className="px-2.5 py-2.5 text-right font-medium text-sky-300">{b.fours}</td>
                      <td className="px-2.5 py-2.5 text-right font-medium text-emerald-300">{b.sixes}</td>
                      <td className="pl-2.5 py-2.5 text-right text-slate-300">{Number(b.strikeRate).toFixed(1)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {cardTab === 'bowling' && (
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Bowler</th>
                  <th className="px-2.5 py-2.5 text-right">O</th>
                  <th className="px-2.5 py-2.5 text-right">R</th>
                  <th className="px-2.5 py-2.5 text-right">W</th>
                  <th className="pl-2.5 py-2.5 text-right">ECON</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {(scoreboard.bowlingCard || []).length === 0 ? (
                  <tr><td colSpan={5} className="py-5 text-center text-slate-500">No bowling figures yet.</td></tr>
                ) : (
                  scoreboard.bowlingCard.map((bw) => (
                    <tr key={bw.name} className="transition hover:bg-obsidian-850/60">
                      <td className="py-2.5 pr-4 font-semibold text-white">{bw.name}</td>
                      <td className="px-2.5 py-2.5 text-right text-slate-300">{bw.overs}</td>
                      <td className="px-2.5 py-2.5 text-right text-slate-300">{bw.runs}</td>
                      <td className="px-2.5 py-2.5 text-right font-display text-sm font-bold text-rose-300">{bw.wickets}</td>
                      <td className="pl-2.5 py-2.5 text-right font-semibold text-emerald-300">{Number(bw.economy).toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {cardTab === 'overs' && (
            <div className="grid gap-2 py-1 sm:grid-cols-2">
              {(scoreboard.overSummaries || []).length === 0 ? (
                <p className="col-span-full py-5 text-center text-slate-500">No overs started yet.</p>
              ) : (
                [...scoreboard.overSummaries].reverse().map((ov) => (
                  <div key={`${ov.innings}-${ov.overNo}`} className="kb-panel flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <div className="shrink-0">
                      <div className="text-xs font-bold text-white">Over {ov.overNo}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {ov.runs} runs · {ov.wickets} wkt
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {ov.badges.map((bg, idx) => (
                        <span
                          key={idx}
                          className={`inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-full border px-1.5 text-[10px] font-bold ${getBallBadgeClasses(bg)}`}
                        >
                          {bg}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
