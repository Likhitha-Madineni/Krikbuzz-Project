import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';
import UserAvatar from '../components/UserAvatar';
import { plural } from '../utils/formatters';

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

  const stats = [
    { label: 'Points', value: totalPoints, tone: 'text-orange' },
    { label: 'Exact hits', value: exactHits, tone: 'text-ice' },
    { label: 'Predictions', value: predictions.length },
  ];

  return (
    <>
      <div className="studio">
        <div className="wrap flex flex-wrap items-end justify-between gap-x-14 gap-y-8 py-10">
          <div className="flex min-w-0 items-center gap-5">
            <UserAvatar name={user?.name} size="lg" />
            <div className="min-w-0">
              <h1 className="headline break-words text-4xl sm:text-5xl">{user?.name}</h1>
              <p className="mt-1 break-all text-on-coal-2">{user?.email}{isAdmin && ' · Admin'}</p>
            </div>
          </div>
          <dl className="flex gap-10">
            {stats.map(({ label, value, tone = '' }) => (
              <div key={label}>
                <dt className="label">{label}</dt>
                <dd className={`figure text-6xl ${tone}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="wrap py-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="headline text-[2.5rem] leading-none sm:text-6xl">Your calls.</h2>
          <Link to="/match/demo?tab=predict" className="kb-btn-primary">Predict the next over</Link>
        </div>

        {loading ? (
          <div className="mt-6 space-y-2" role="status" aria-label="Loading your predictions">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton h-12" />)}
          </div>
        ) : predictions.length === 0 ? (
          <p className="mt-6 border-t border-line py-6 text-lg text-ink-2">Nothing yet. Pick a range for the next over and the result lands here.</p>
        ) : (
          <table className="stat-table mt-6">
            <thead>
              <tr>
                <th scope="col" className="text-left">Over</th>
                <th scope="col" className="pl-3 text-right">Your call</th>
                <th scope="col" className="pl-3 text-right">Result</th>
                <th scope="col" className="pl-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {predictions.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="py-3 text-left font-semibold">Over {p.over} <span className="font-normal text-ink-2">innings {p.innings}</span></th>
                  <td>{p.bucket.replace('-', '–')}</td>
                  <td>{p.status === 'SCORED' ? plural(p.actualRuns, 'run') : 'In play'}</td>
                  <td className={`font-bold ${p.pointsAwarded > 0 ? 'text-orange-ink' : 'text-ink-2'}`}>{p.status === 'SCORED' ? `+${p.pointsAwarded}` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
