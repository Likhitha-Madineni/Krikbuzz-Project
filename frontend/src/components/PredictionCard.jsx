import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';
import { extractApiError, handleArrowKeys, plural } from '../utils/formatters';

const BUCKETS = [
  { id: '0-5', label: '0–5', sub: 'Tight over' },
  { id: '6-10', label: '6–10', sub: 'Balanced' },
  { id: '11+', label: '11+', sub: 'Big hitting' },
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

  // Balls still to come before the target over starts
  const ballsUntilLock = Math.min(6, Math.max(0, (targetOver - 1) * 6 - (scoreboard?.legalBalls || 0)));
  const elapsed = ((6 - ballsUntilLock) / 6) * 100;

  return (
    <section aria-label="Over predictions">
      <p className="label">Predictions</p>
      <h2 className="headline mt-1 text-[1.75rem]">
        {canPredictOver ? `How many runs in over ${targetOver}?` : 'Predictions are closed'}
      </h2>

      {canPredictOver && (
        <>
          <div className="mt-3 h-3 bg-paper-deep" role="progressbar" aria-label="Time until predictions lock" aria-valuemin={0} aria-valuemax={6} aria-valuenow={6 - ballsUntilLock}>
            <div className="h-full origin-left bg-orange transition-transform duration-300" style={{ transform: `scaleX(${elapsed / 100})` }} />
          </div>
          <p className="mt-2 flex justify-between gap-3 text-sm">
            <strong className="font-bold">{ballsUntilLock > 0 ? `Locks in ${plural(ballsUntilLock, 'ball')}` : 'Locks on the next ball'}</strong>
            <span>Innings {innings}</span>
          </p>
        </>
      )}

      {!isAuthenticated ? (
        <>
          <p className="mt-2 text-sm text-ink-2">10 points for the right range, 3 for the one next to it.</p>
          <Link to="/login" className="kb-btn-primary mt-4 w-full">Log in to play</Link>
        </>
      ) : !canPredictOver ? (
        <p className="mt-2 text-sm text-ink-2">Every over in this innings has started. The next innings opens a new round.</p>
      ) : existingForTarget ? (
        <div className="mt-4 flex animate-rise items-center gap-4 bg-ink px-4 py-3.5 text-on-coal">
          <span className="figure shrink-0 whitespace-nowrap pt-1 text-5xl text-orange">{existingForTarget.bucket.replace('-', '–')}</span>
          <p className="text-sm">
            <strong className="block text-base font-bold">Prediction locked</strong>
            Scored when over {targetOver} ends.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Runs bucket prediction" onKeyDown={handleArrowKeys}>
            {BUCKETS.map((b) => {
              const active = selectedBucket === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedBucket(b.id)}
                  className={`min-h-[88px] rounded-[3px] px-2 pb-2 pt-3 text-center transition-colors ${
                    active ? 'bg-ink text-on-coal' : 'bg-paper-deep hover:bg-line'
                  }`}
                >
                  <span className={`figure block whitespace-nowrap text-4xl ${active ? 'text-orange' : ''}`}>{b.label}</span>
                  <span className="mt-1 block text-xs font-semibold">{b.sub}</span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={handleSubmit} disabled={submitting} className="kb-btn-primary mt-2 w-full">
            {submitting ? 'Locking your prediction' : `Lock ${selectedBucket.replace('-', '–')} runs for over ${targetOver}`}
          </button>
          <p className="mt-2 text-xs text-ink-2">10 points for the right range · 3 for the one next to it</p>
        </>
      )}

      {feedback.text && (
        <p role="alert" className={`mt-3 px-3.5 py-2.5 text-sm font-semibold ${feedback.type === 'success' ? 'bg-ice-soft text-ice-ink' : 'bg-orange-soft text-orange-ink'}`}>
          {feedback.text}
        </p>
      )}

      {isAuthenticated && predictions.length > 0 && (
        <>
          <h3 className="label mt-5">Your results</h3>
          <ul className="mt-1 max-h-44 overflow-y-auto text-sm" tabIndex={0} aria-label="Your predictions">
            {predictions.slice(0, 10).map((p) => (
              <li key={p.id} className="flex justify-between gap-3 border-b border-line py-2">
                <span>Over {p.over} · {p.bucket.replace('-', '–')} runs</span>
                {p.status === 'SCORED' ? (
                  <span className={`shrink-0 tabular-nums ${p.pointsAwarded > 0 ? 'font-bold text-orange-ink' : 'text-ink-2'}`}>
                    {plural(p.actualRuns, 'run')} · +{p.pointsAwarded}
                  </span>
                ) : (
                  <span className="shrink-0 text-ink-2">In play</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
