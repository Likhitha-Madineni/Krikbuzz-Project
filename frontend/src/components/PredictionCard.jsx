import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Flame, Lock, Target, TrendingDown, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';
import { extractApiError, handleArrowKeys } from '../utils/formatters';

const BUCKETS = [
  { id: '0-5', label: '0–5', sub: 'Tight over', icon: TrendingDown, ring: 'border-sky-400 bg-sky-500/15 text-sky-200' },
  { id: '6-10', label: '6–10', sub: 'Balanced', icon: TrendingUp, ring: 'border-emerald-400 bg-emerald-500/15 text-emerald-200' },
  { id: '11+', label: '11+', sub: 'Big hitting', icon: Flame, ring: 'border-amber-400 bg-amber-500/15 text-amber-200' },
];

export default function PredictionCard({ matchId, scoreboard, refreshTrigger, onPredicted }) {
  const { isAuthenticated, user } = useAuth();
  const [selectedBucket, setSelectedBucket] = useState('6-10');
  const [predictions, setPredictions] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const innings = scoreboard?.currentInnings || 1;
  const targetOver = scoreboard?.nextPredictableOver || 1;
  const totalOvers = scoreboard?.totalOvers || 5;
  const canPredictOver = targetOver <= totalOvers;

  const existingForTarget = predictions.find(
    (p) => p.loopNo === scoreboard?.loopCount && p.innings === innings && p.over === targetOver
  );

  const loadMine = useCallback(async () => {
    if (!isAuthenticated) {
      setPredictions([]);
      return;
    }
    try {
      const data = await matchApi.myPredictions(matchId);
      setPredictions(data.predictions || []);
    } catch {
      // non-fatal
    }
  }, [matchId, isAuthenticated, user?.id]);

  useEffect(() => {
    loadMine();
  }, [loadMine, refreshTrigger]);

  // Drop the previous user's predictions and feedback when the session changes
  useEffect(() => {
    setPredictions([]);
    setFeedback({ type: '', text: '' });
  }, [user?.id]);

  const handleSubmit = async () => {
    if (!isAuthenticated || !canPredictOver) return;
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      await matchApi.predict(matchId, { innings, over: targetOver, bucket: selectedBucket });
      setFeedback({ type: 'success', text: `Locked in ${selectedBucket} runs for Innings ${innings}, Over ${targetOver}!` });
      await loadMine();
      onPredicted?.();
    } catch (err) {
      setFeedback({ type: 'error', text: extractApiError(err, 'Could not submit prediction.') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="kb-card p-5" aria-label="Over predictions">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-white">Predict Next Over</h2>
            <p className="text-[11px] text-slate-400">
              <span className="font-semibold text-emerald-400">+10</span> exact ·{' '}
              <span className="font-semibold text-amber-300">+3</span> adjacent
            </p>
          </div>
        </div>
        {canPredictOver ? (
          <span className="shrink-0 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
            Inn {innings} · Ov {targetOver}
          </span>
        ) : (
          <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-slate-700 bg-obsidian-950 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
            <Lock className="h-3 w-3" /> Locked
          </span>
        )}
      </div>

      {!isAuthenticated ? (
        <div className="kb-panel mt-4 p-5 text-center">
          <Lock className="mx-auto h-5 w-5 text-slate-500" />
          <p className="mt-2 text-xs font-medium text-slate-200">Sign in to make live over predictions</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Compete with fans on every over and top the leaderboard.</p>
          <Link to="/login" className="kb-btn-primary mt-3.5 h-9 px-5 text-xs">
            Log in to play
          </Link>
        </div>
      ) : !canPredictOver ? (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <div className="flex items-center gap-1.5 font-semibold">
            <Lock className="h-3.5 w-3.5" />
            All overs in Innings {innings} have started
          </div>
          <p className="mt-1 text-amber-200/80">Next prediction window opens automatically when the next innings starts.</p>
        </div>
      ) : existingForTarget ? (
        <div className="mt-4 animate-pop-in rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Prediction Locked
            </div>
            <span className="rounded-lg bg-emerald-500/20 px-2.5 py-0.5 font-display text-sm font-bold text-white">
              {existingForTarget.bucket} runs
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-300">
            Waiting for Innings {innings}, Over {targetOver} to complete for automatic scoring.
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Runs bucket prediction" onKeyDown={handleArrowKeys}>
            {BUCKETS.map((b) => {
              const Icon = b.icon;
              const active = selectedBucket === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedBucket(b.id)}
                  className={`group flex flex-col items-center rounded-xl border px-3 py-3.5 text-center transition-all active:scale-95 ${
                    active
                      ? `${b.ring} shadow-lg`
                      : 'border-slate-700/80 bg-obsidian-950/80 text-slate-300 hover:border-slate-600 hover:bg-obsidian-850'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? '' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  <div className="mt-1.5 font-display text-lg font-bold text-white">{b.label}</div>
                  <div className="text-[10px] font-medium opacity-80">{b.sub}</div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="kb-btn-primary mt-3.5 w-full"
          >
            {submitting ? 'Locking prediction…' : `Lock ${selectedBucket} runs for Over ${targetOver}`}
          </button>
        </div>
      )}

      {feedback.text && (
        <div
          role="alert"
          className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === 'success'
              ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border border-rose-500/35 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Prediction History */}
      {isAuthenticated && predictions.length > 0 && (
        <div className="mt-5 border-t border-slate-800/80 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Your Predictions</h3>
            <span className="text-[10px] text-slate-500">{predictions.length} total</span>
          </div>
          <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto pr-1">
            {predictions.slice(0, 10).map((p) => (
              <div
                key={p.id}
                className="kb-panel flex items-center justify-between px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">I{p.innings} · Ov {p.over}</span>
                  <span className="rounded-md bg-obsidian-800 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-200">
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
                    {p.actualRuns}r · +{p.pointsAwarded} pts
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300/80">
                    <Clock className="h-3 w-3" /> Pending
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
