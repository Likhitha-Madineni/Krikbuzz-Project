import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';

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

  return (
    <section aria-label="Prediction leaderboard">
      <div className="flex items-center justify-between">
        <h2 className="label">Live leaderboard · predictions</h2>
        <button type="button" onClick={load} className="-mr-3 inline-flex h-11 w-11 items-center justify-center text-ink-3 transition-colors hover:text-ink" aria-label="Refresh leaderboard">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {loading ? (
        <div className="space-y-2" role="status" aria-label="Loading the leaderboard">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-11" />)}
        </div>
      ) : entries.length === 0 ? (
        <p className="border-t border-line py-4 text-ink-2">No scores yet. Predict the next over to open the board.</p>
      ) : (
        <div className="max-h-[420px] overflow-y-auto" tabIndex={0} role="group" aria-label="Rankings">
          <table className="stat-table">
            <thead>
              <tr>
                <th scope="col" className="w-14 pl-2 text-left">Rank</th>
                <th scope="col" className="text-left">Player</th>
                <th scope="col" className="hidden pl-3 text-right sm:table-cell">Exact</th>
                <th scope="col" className="pl-3 pr-2 text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const isMe = user && entry.userId === user.id;
                return (
                  <tr key={entry.userId} className={isMe ? 'bg-orange-soft font-bold' : ''}>
                    <td className="!pl-2 !text-left">{entry.rank}</td>
                    <th scope="row" className={`max-w-[160px] truncate py-2.5 text-left ${isMe ? 'font-bold' : 'font-medium'}`}>{isMe ? 'You' : entry.userName}</th>
                    <td className="hidden sm:table-cell">{entry.exactHits} of {entry.totalPredictions}</td>
                    <td className="pr-2 font-bold">{entry.totalPoints}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
