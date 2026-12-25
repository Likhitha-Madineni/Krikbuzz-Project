import { useCallback, useEffect, useState } from 'react';
import { Award, Crown, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';
import UserAvatar from './UserAvatar';

export default function Leaderboard({ matchId, refreshTrigger }) {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await matchApi.leaderboard(matchId);
      setEntries(data.leaderboard || []);
    } catch {
      // keep previous state
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    load();
  }, [load, refreshTrigger]);

  const myEntry = user ? entries.find((e) => e.userId === user.id) : null;

  return (
    <section className="kb-card p-5" aria-label="Prediction leaderboard">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-400">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-white">Leaderboard</h2>
            <p className="text-[11px] text-slate-400">Live rankings · updated every over</p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-obsidian-950 text-slate-400 transition hover:border-slate-700 hover:text-white"
          aria-label="Refresh leaderboard"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Current user's standing */}
      {myEntry && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-xs">
          <span className="font-medium text-emerald-200">
            Your rank: <strong className="font-display text-white">#{myEntry.rank}</strong>
          </span>
          <span className="font-display font-bold text-emerald-300 tabular-nums">
            {myEntry.totalPoints} pts
          </span>
        </div>
      )}

      {loading ? (
        <div className="mt-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-obsidian-800/70" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="kb-panel mt-4 p-6 text-center">
          <Award className="mx-auto h-6 w-6 text-slate-600" />
          <p className="mt-2 text-xs font-medium text-slate-300">No scores on the board yet</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Make a prediction before the next over starts!</p>
        </div>
      ) : (
        <div className="mt-3.5 space-y-2">
          {entries.map((entry) => {
            const isMe = user && entry.userId === user.id;
            const podiumStyle =
              entry.rank === 1
                ? 'border-amber-500/40 bg-gradient-to-r from-amber-500/15 to-obsidian-950/80'
                : entry.rank === 2
                ? 'border-slate-500/40 bg-gradient-to-r from-slate-400/10 to-obsidian-950/80'
                : entry.rank === 3
                ? 'border-orange-500/35 bg-gradient-to-r from-orange-500/10 to-obsidian-950/80'
                : 'border-slate-800/80 bg-obsidian-950/75';

            const rankBadge =
              entry.rank === 1
                ? 'bg-amber-400 text-obsidian-950'
                : entry.rank === 2
                ? 'bg-slate-300 text-obsidian-950'
                : entry.rank === 3
                ? 'bg-orange-400 text-obsidian-950'
                : 'bg-obsidian-800 text-slate-300';

            return (
              <div
                key={entry.userId}
                className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 transition ${podiumStyle} ${
                  isMe ? 'ring-1 ring-inset ring-emerald-500/50' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-bold ${rankBadge}`}>
                    {entry.rank === 1 ? <Crown className="h-3.5 w-3.5" /> : entry.rank}
                  </span>
                  <UserAvatar name={entry.userName} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">
                      {entry.userName} {isMe && <span className="text-[10px] font-semibold text-emerald-400">(You)</span>}
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      {entry.exactHits} exact · {entry.adjacentHits} close · {entry.totalPredictions} picks
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <div className="font-display text-sm font-bold text-emerald-400">{entry.totalPoints}</div>
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">pts</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
