import { Radio, Sparkles } from 'lucide-react';
import { formatTime, getBallBadgeClasses, getBallLabel } from '../utils/formatters';

export default function BallFeed({ balls }) {
  if (!balls || balls.length === 0) {
    return (
      <div className="kb-card p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
          <Radio className="h-6 w-6 text-emerald-400 animate-pulse-live" />
        </div>
        <p className="mt-3 font-display text-base font-bold text-white">Waiting for the next delivery…</p>
        <p className="mt-1 text-xs text-slate-400">Live ball-by-ball updates stream automatically every ~3 seconds.</p>
      </div>
    );
  }

  // Group deliveries by (innings, overNo) for broadcast-style timeline clarity
  const groups = [];
  for (const ball of balls) {
    const key = `${ball.innings}-${ball.overNo}`;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = { key, innings: ball.innings, overNo: ball.overNo, balls: [], totalRuns: 0, wickets: 0 };
      groups.push(group);
    }
    group.balls.push(ball);
    group.totalRuns += ball.totalRuns || 0;
    if (ball.isWicket) group.wickets += 1;
  }

  return (
    <div className="space-y-4" role="feed" aria-label="Ball by ball commentary timeline">
      {groups.map((group) => (
        <div key={group.key} className="space-y-2">
          {/* Over Header */}
          <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-obsidian-950/90 px-3.5 py-2">
            <div className="flex items-center gap-2">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-emerald-400">
                Innings {group.innings} · Over {group.overNo}
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {group.totalRuns} runs · {group.wickets} wkt
              </span>
            </div>
            <div className="flex items-center gap-1">
              {[...group.balls].reverse().map((b) => {
                const bg = getBallLabel(b);
                return (
                  <span
                    key={b.seq}
                    className={`inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border px-1 text-[9px] font-bold ${getBallBadgeClasses(bg)}`}
                  >
                    {bg}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Deliveries inside this over */}
          <div className="space-y-2">
            {group.balls.map((ball) => {
              const badge = getBallLabel(ball);
              const isBig = ball.isWicket || ball.runsOffBat === 6 || ball.runsOffBat === 4;
              return (
                <article
                  key={ball.seq}
                  className={`kb-card animate-slide-in p-4 transition-colors ${
                    ball.isWicket
                      ? 'border-rose-500/45 bg-rose-950/15'
                      : ball.runsOffBat === 6
                      ? 'border-emerald-500/45 bg-emerald-950/15'
                      : ball.runsOffBat === 4
                      ? 'border-sky-500/35 bg-sky-950/10'
                      : 'hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
                      <span
                        className={`inline-flex h-10 min-w-[2.5rem] items-center justify-center rounded-xl border px-2 font-display text-sm font-bold tabular-nums ${getBallBadgeClasses(badge)}`}
                      >
                        {badge}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-slate-400">
                        {ball.overNotation}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-white">
                          {ball.bowler} <span className="font-normal text-slate-500">to</span> {ball.batter}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500">
                          <span className="rounded-md border border-slate-800 bg-obsidian-950 px-1.5 py-0.5 font-mono text-slate-400">
                            #{ball.seq}
                          </span>
                          <span className="tabular-nums">{formatTime(ball.createdAt)}</span>
                        </div>
                      </div>

                      <div className={`mt-1 text-xs font-semibold ${
                        ball.isWicket
                          ? 'text-rose-300'
                          : ball.runsOffBat === 6
                          ? 'text-emerald-300'
                          : ball.runsOffBat === 4
                          ? 'text-sky-300'
                          : 'text-slate-300'
                      }`}>
                        {ball.eventSummary}
                      </div>

                      {ball.commentary ? (
                        <div className={`mt-2 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                          isBig
                            ? 'border-slate-700/70 bg-obsidian-950/80 text-slate-100'
                            : 'border-slate-800/80 bg-obsidian-950/60 text-slate-300'
                        }`}>
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <div className="min-w-0 flex-1">
                            <span>{ball.commentary}</span>
                            {ball.commentarySource === 'gemini' && (
                              <span className="ml-2 inline-flex rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 align-middle text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                                Gemini AI
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="flex gap-0.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/70 animate-typing-dot" />
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/70 animate-typing-dot [animation-delay:0.15s]" />
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/70 animate-typing-dot [animation-delay:0.3s]" />
                          </span>
                          Generating AI commentary…
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
