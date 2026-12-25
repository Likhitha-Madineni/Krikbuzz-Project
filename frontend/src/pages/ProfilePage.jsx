import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Clock, Shield, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';
import UserAvatar from '../components/UserAvatar';

export default function ProfilePage() {
  const { user, isAdmin } = useAuth();
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    matchApi.myPredictions('demo')
      .then((d) => setPredictions(d.predictions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totalPoints = predictions
    .filter((p) => p.status === 'SCORED')
    .reduce((sum, p) => sum + (p.pointsAwarded || 0), 0);
  const exactHits = predictions.filter((p) => p.pointsAwarded === 10).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header card */}
      <div className="kb-card overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-emerald-950/70 via-obsidian-850 to-sky-950/50 stadium-grid-overlay" />
        <div className="px-6 pb-6">
          <div className="-mt-8 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <UserAvatar name={user?.name} size="lg" className="ring-4 ring-obsidian-900" />
              <div className="pb-1">
                <h1 className="font-display text-2xl font-bold text-white">{user?.name}</h1>
                <p className="text-sm text-slate-400">{user?.email}</p>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              isAdmin
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
            }`}>
              {isAdmin && <Shield className="h-3.5 w-3.5" />}
              {user?.role}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="kb-panel p-4 text-center">
              <Award className="mx-auto h-5 w-5 text-emerald-400" />
              <div className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">{totalPoints}</div>
              <div className="text-[11px] font-medium text-slate-400">Total Points</div>
            </div>
            <div className="kb-panel p-4 text-center">
              <Target className="mx-auto h-5 w-5 text-sky-400" />
              <div className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">{predictions.length}</div>
              <div className="text-[11px] font-medium text-slate-400">Predictions</div>
            </div>
            <div className="kb-panel p-4 text-center">
              <Award className="mx-auto h-5 w-5 text-amber-400" />
              <div className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">{exactHits}</div>
              <div className="text-[11px] font-medium text-slate-400">Exact Hits</div>
            </div>
          </div>
        </div>
      </div>

      {/* Prediction History */}
      <div className="kb-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Prediction History</h2>
          <Link to="/match/demo?tab=predict" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:underline">
            Predict next over <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-4 space-y-2">
            {[1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-obsidian-800/70" />)}
          </div>
        ) : predictions.length === 0 ? (
          <div className="kb-panel mt-4 p-8 text-center">
            <Target className="mx-auto h-7 w-7 text-slate-600" />
            <p className="mt-2 text-xs font-medium text-slate-300">You haven&apos;t made any predictions yet.</p>
            <Link to="/match/demo?tab=predict" className="kb-btn-primary mt-4 h-9 px-5 text-xs">
              Join Live Match
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {predictions.map((p) => (
              <div key={p.id} className="kb-panel flex items-center justify-between px-4 py-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-white">Innings {p.innings} · Over {p.over}</span>
                  <span className="rounded-md bg-obsidian-800 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                    {p.bucket}
                  </span>
                </div>
                {p.status === 'SCORED' ? (
                  <span className={`font-bold tabular-nums ${
                    p.pointsAwarded === 10
                      ? 'text-emerald-400'
                      : p.pointsAwarded === 3
                      ? 'text-amber-300'
                      : 'text-slate-500'
                  }`}>
                    {p.actualRuns} runs · +{p.pointsAwarded} pts
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-amber-300/80">
                    <Clock className="h-3.5 w-3.5" /> Pending
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
