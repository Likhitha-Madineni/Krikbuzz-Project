import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import LastResult from './LastResult';
import { describeBadge, formatTime, getBallBadgeClasses, plural } from '../utils/formatters';

const cardTabs = [
  { id: 'commentary', label: 'Commentary' },
  { id: 'batting', label: 'Batting' },
  { id: 'bowling', label: 'Bowling' },
  { id: 'overs', label: 'Overs' },
];

/**
 * `view="hero"` is the charcoal live scoreboard. `view="card"` is the tabbed match centre, with the
 * commentary passed in as `children`. `brief` keeps only the score on phones while another section is open.
 */
export default function Scoreboard({ scoreboard, wsStatus, isOfflineCache, replayedCount, onRefresh, view = 'hero', latestBall, brief = false, children }) {
  const [cardTab, setCardTab] = useState('commentary');

  if (!scoreboard) return null;

  const statusMeta = {
    live: { label: 'Live', tone: 'text-orange' },
    connecting: { label: 'Connecting', tone: 'text-on-coal-2' },
    reconnecting: { label: 'Catching up', tone: 'text-ice' },
    offline: { label: 'Offline', tone: 'text-on-coal-2' },
  }[wsStatus] || { label: 'Live', tone: 'text-orange' };

  const maxLegal = (scoreboard.totalOvers || 5) * 6;

  const strikerStats = (scoreboard.battingCard || []).find((b) => b.name === scoreboard.currentStriker);
  const nonStrikerStats = (scoreboard.battingCard || []).find((b) => b.name === scoreboard.currentNonStriker);
  const bowlerStats = (scoreboard.bowlingCard || []).find((b) => b.name === scoreboard.currentBowler);

  if (view === 'card') {
    return (
      <section aria-label="Match centre">
        <div className="flex gap-7 overflow-x-auto overflow-y-hidden border-b border-line pb-px">
          {cardTabs.map((tab) => (
            <button key={tab.id} type="button" onClick={() => setCardTab(tab.id)} aria-pressed={cardTab === tab.id} data-active={cardTab === tab.id} className="kb-tab">
              {tab.label}
            </button>
          ))}
        </div>
        <div key={cardTab} className="animate-rise pt-5">
          {cardTab === 'commentary' && (
            <>
              {children}
              <div className="mt-10"><BattingTable scoreboard={scoreboard} /></div>
            </>
          )}
          {cardTab === 'batting' && <BattingTable scoreboard={scoreboard} />}
          {cardTab === 'bowling' && <BowlingTable scoreboard={scoreboard} />}
          {cardTab === 'overs' && <OversTable scoreboard={scoreboard} />}
        </div>
      </section>
    );
  }

  const isUpcoming = scoreboard.status === 'UPCOMING';
  const chasing = scoreboard.targetRuns != null;
  const ballsLeft = Math.max(0, maxLegal - (scoreboard.legalBalls || 0));
  const inningsOver = ballsLeft === 0 || scoreboard.wickets >= 10 || Boolean(scoreboard.matchResult);
  const phoneDetail = brief ? 'hidden lg:block' : '';
  const none = <span aria-label="Not yet">–</span>;

  let situation = `${scoreboard.battingTeam} are setting a target`;
  if (scoreboard.matchResult) situation = scoreboard.matchResult;
  else if (scoreboard.runsNeeded != null) situation = `${scoreboard.battingTeam} need ${plural(scoreboard.runsNeeded, 'run')} from ${plural(scoreboard.ballsRemaining, 'ball')}`;
  else if (isUpcoming) situation = 'This match has not started';
  else if (inningsOver) situation = `${scoreboard.bowlingTeam} need ${plural(scoreboard.totalRuns + 1, 'run')} to win`;

  // A target exists only once the second side bats, so the first innings shows its own figures
  const boundaries = (scoreboard.battingCard || []).reduce((sum, b) => sum + b.fours + b.sixes, 0);
  const runRate = Number(scoreboard.runRate || 0);
  const facts = chasing
    ? [
        { label: 'Current RR', value: runRate.toFixed(2) },
        { label: 'Required RR', value: scoreboard.requiredRunRate != null ? Number(scoreboard.requiredRunRate).toFixed(2) : none, tone: 'text-orange' },
        { label: 'Runs needed', value: scoreboard.runsNeeded ?? none },
        { label: 'Balls left', value: ballsLeft },
      ]
    : [
        { label: 'Current RR', value: runRate.toFixed(2) },
        { label: 'Boundaries', value: boundaries, tone: 'text-orange' },
        { label: 'Wickets left', value: 10 - scoreboard.wickets },
        { label: 'Balls left', value: ballsLeft },
      ];

  return (
    <section className="studio" aria-label="Live broadcast scoreboard">
      <div className="wrap pb-8 pt-6 lg:pb-10">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-on-coal-2">
          <p>
            {!isUpcoming && (
              <strong className={`mr-2 font-bold uppercase ${statusMeta.tone}`}>
                <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-current" aria-hidden="true" />
                {scoreboard.status === 'COMPLETED' ? 'Finished' : statusMeta.label}
              </strong>
            )}
            {scoreboard.currentInnings === 1 ? '1st' : '2nd'} innings · {scoreboard.totalOvers} overs a side
            {replayedCount > 0 && <span className="text-ice"> · caught up on {plural(replayedCount, 'missed ball')}</span>}
          </p>
          <p className="flex items-center gap-1">
            {latestBall && <span className="hidden tabular-nums sm:inline">Updated {formatTime(latestBall.createdAt)}</span>}
            {onRefresh && (
              <button type="button" onClick={onRefresh} className="-my-2 inline-flex h-11 w-11 items-center justify-center transition-colors hover:text-on-coal" aria-label="Sync scoreboard">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </p>
        </div>

        {isOfflineCache && (
          <p role="status" className="mt-3 bg-ice px-4 py-2.5 text-sm font-semibold text-ink">
            You are offline. This is the last score we saved; live updates resume by themselves.
          </p>
        )}

        {!isUpcoming && <LastResult scoreboard={scoreboard} />}

        <div className="mt-4 grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="min-w-0">
            <h1 className="headline text-[1.75rem] uppercase sm:text-4xl">
              {scoreboard.battingTeam} <span className="mx-1.5 font-semibold lowercase text-on-coal-2">vs</span>{' '}
              <span className="text-on-coal-2">{scoreboard.bowlingTeam}</span>
            </h1>

            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
              <p className="figure whitespace-nowrap text-[clamp(6.25rem,28vw,12rem)] tracking-[-0.045em]">
                <span key={`r${scoreboard.totalRuns}`} className="inline-block animate-roll">{scoreboard.totalRuns}</span>
                /
                <span key={`w${scoreboard.wickets}`} className="inline-block animate-roll">{scoreboard.wickets}</span>
              </p>
              <dl className="flex gap-10 sm:block sm:space-y-5">
                <div>
                  <dt className="label">Overs</dt>
                  <dd className="figure text-4xl sm:text-5xl">{scoreboard.overs}</dd>
                </div>
                <div>
                  <dt className="label">{chasing ? 'Target' : 'On course for'}</dt>
                  <dd className="figure text-4xl text-ice sm:text-5xl">
                    {chasing ? scoreboard.targetRuns : Math.round(runRate * scoreboard.totalOvers)}
                  </dd>
                </div>
              </dl>
            </div>

            <p
              role="status"
              className={`mt-3 text-xl font-bold sm:text-2xl ${scoreboard.matchResult ? 'w-fit animate-rise bg-orange px-4 py-2.5 text-ink' : ''}`}
            >
              {situation}
            </p>

            <div className={phoneDetail}>
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
                {facts.map(({ label, value, tone = '' }) => (
                  <div key={label}>
                    <dt className="label">{label}</dt>
                    <dd className={`figure text-[2.75rem] ${tone}`}>{value}</dd>
                  </div>
                ))}
              </dl>
              <RunsByOver overs={scoreboard.overSummaries} totalOvers={scoreboard.totalOvers} />
            </div>
          </div>

          <aside className={`self-start bg-coal-2 px-5 py-5 sm:px-7 ${phoneDetail}`} aria-label="Players in the middle">
            <h2 className="label">{inningsOver ? 'Last at the crease' : 'At the crease'}</h2>
            <Batter name={scoreboard.currentStriker} stats={strikerStats} onStrike={!inningsOver} />
            <Batter name={scoreboard.currentNonStriker} stats={nonStrikerStats} />

            <div className="mt-5 border-t border-coal-3 pt-4">
              <h2 className="label">Bowling</h2>
              <div className="flex items-center justify-between gap-4">
                <p className="text-lg font-bold">{scoreboard.currentBowler || 'Not recorded'}</p>
                <p className="figure whitespace-nowrap text-4xl text-ice">
                  {bowlerStats?.wickets ?? 0}<span className="mx-0.5">-</span>{bowlerStats?.runs ?? 0}
                </p>
              </div>
              <p className="text-sm text-on-coal-2">
                Economy {Number(bowlerStats?.economy ?? 0).toFixed(2)} · spell of {bowlerStats?.overs ?? '0.0'} overs
              </p>
            </div>

            <div className="mt-5 border-t border-coal-3 pt-4">
              <h2 className="label">Recent balls</h2>
              <ol className="mt-2 flex gap-2">
                {(scoreboard.recentBalls || []).slice(-6).map((badge, i, shown) => (
                  <li
                    key={i === shown.length - 1 ? `latest-${scoreboard.lastSeq}` : i}
                    className={`figure flex h-12 min-w-0 flex-1 items-center justify-center text-2xl ${getBallBadgeClasses(badge)} ${i === shown.length - 1 ? 'animate-roll' : ''}`}
                  >
                    <span aria-hidden="true" className="pt-1">{badge}</span>
                    <span className="sr-only">{describeBadge(badge)}</span>
                  </li>
                ))}
                {(scoreboard.recentBalls || []).length === 0 && <li className="py-3 text-sm text-on-coal-2">Waiting for the first ball</li>}
              </ol>
            </div>
          </aside>
        </div>
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}

function Batter({ name, stats, onStrike = false }) {
  return (
    <div className="mt-3 first-of-type:mt-1">
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 text-lg font-bold leading-tight">
          {name || 'Not recorded'}{onStrike && <><span aria-hidden="true">*</span><span className="sr-only"> on strike</span></>}
        </p>
        <p className={`figure whitespace-nowrap ${onStrike ? 'text-[2.75rem] text-orange' : 'text-4xl'}`}>
          {stats?.runs ?? 0} ({stats?.balls ?? 0})
        </p>
      </div>
      <p className="text-sm text-on-coal-2">
        4s {stats?.fours ?? 0} · 6s {stats?.sixes ?? 0} · SR {Number(stats?.strikeRate ?? 0).toFixed(1)}
      </p>
    </div>
  );
}

/** Runs from each over as bars; a wicket in the over is marked above its bar. */
function RunsByOver({ overs = [], totalOvers = 5 }) {
  const top = Math.max(12, ...overs.map((o) => o.runs));
  const ceiling = Math.ceil(top / 4) * 4;
  const ticks = [ceiling, ceiling / 2, 0];
  return (
    <figure className="mt-8 border-t border-coal-3 pt-4">
      <figcaption className="label">Over by over · Runs</figcaption>
      <div className="mt-2 flex gap-2 bg-orange px-3 pb-2 pt-4 text-xs font-semibold text-ink">
        <div className="flex h-28 flex-col justify-between text-right leading-none tabular-nums" aria-hidden="true">
          {ticks.map((t) => <span key={t}>{t}</span>)}
        </div>
        <ol className="flex min-w-0 flex-1 gap-[3px]">
          {Array.from({ length: totalOvers }, (_, i) => {
            const over = overs.find((o) => o.overNo === i + 1);
            return (
              <li key={i} className="flex min-w-0 flex-1 flex-col">
                <span className="flex h-28 flex-col justify-end border-b border-ink">
                  {over && (
                    <>
                      {totalOvers <= 10 && (
                        <span className="pb-1 text-center text-sm font-bold leading-none" aria-hidden="true">
                          {over.runs}{over.wickets > 0 && `, ${over.wickets}W`}
                        </span>
                      )}
                      <span className="block origin-bottom bg-bar transition-[height] duration-300" style={{ height: `${(over.runs / ceiling) * 82}%`, minHeight: 2 }} aria-hidden="true" />
                    </>
                  )}
                </span>
                <span className="pt-1.5 text-center leading-none">
                  <span className="sr-only">Over </span>{i + 1}
                  {over && <span className="sr-only">: {plural(over.runs, 'run')}, {plural(over.wickets, 'wicket')}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}

function BattingTable({ scoreboard }) {
  const rows = scoreboard.battingCard || [];
  return (
    <section aria-label="Batting scorecard">
      <h3 className="label mb-1">Batting · {scoreboard.battingTeam}</h3>
      {rows.length === 0 ? <p className="py-4 text-ink-2">No balls bowled yet.</p> : (
        <table className="stat-table">
          <thead>
            <tr>
              <th scope="col" className="text-left">Batter</th>
              <th scope="col" className="pl-3 text-right"><abbr title="Runs" className="no-underline">R</abbr></th>
              <th scope="col" className="pl-3 text-right"><abbr title="Balls" className="no-underline">B</abbr></th>
              <th scope="col" className="pl-3 text-right">4s</th>
              <th scope="col" className="pl-3 text-right">6s</th>
              <th scope="col" className="pl-3 text-right"><abbr title="Strike rate" className="no-underline">SR</abbr></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.name}>
                <th scope="row" className="py-2.5 text-left font-semibold">
                  {b.name}{' '}<span className="font-normal text-ink-2">{b.out ? b.dismissal : 'not out'}</span>
                </th>
                <td className="font-bold">{b.runs}</td>
                <td>{b.balls}</td>
                <td>{b.fours}</td>
                <td>{b.sixes}</td>
                <td>{Number(b.strikeRate).toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function BowlingTable({ scoreboard }) {
  const rows = scoreboard.bowlingCard || [];
  return (
    <section aria-label="Bowling figures">
      <h3 className="label mb-1">Bowling · {scoreboard.bowlingTeam}</h3>
      {rows.length === 0 ? <p className="py-4 text-ink-2">No bowling figures yet.</p> : (
        <table className="stat-table">
          <thead>
            <tr>
              <th scope="col" className="text-left">Bowler</th>
              <th scope="col" className="pl-3 text-right"><abbr title="Overs" className="no-underline">O</abbr></th>
              <th scope="col" className="pl-3 text-right"><abbr title="Runs" className="no-underline">R</abbr></th>
              <th scope="col" className="pl-3 text-right"><abbr title="Wickets" className="no-underline">W</abbr></th>
              <th scope="col" className="pl-3 text-right">Economy</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((bw) => (
              <tr key={bw.name}>
                <th scope="row" className="py-2.5 text-left font-semibold">{bw.name}</th>
                <td>{bw.overs}</td>
                <td>{bw.runs}</td>
                <td className="font-bold">{bw.wickets}</td>
                <td>{Number(bw.economy).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function OversTable({ scoreboard }) {
  const rows = [...(scoreboard.overSummaries || [])].reverse();
  return (
    <section aria-label="Overs">
      <h3 className="label mb-1">Overs · {scoreboard.battingTeam}</h3>
      {rows.length === 0 && <p className="py-4 text-ink-2">No overs started yet.</p>}
      <ol>
        {rows.map((ov) => (
          <li key={`${ov.innings}-${ov.overNo}`} className="flex items-center gap-4 border-b border-line py-3">
            <span className="figure w-10 shrink-0 text-4xl"><span className="sr-only">Over </span>{ov.overNo}</span>
            <span className="w-24 shrink-0 text-sm leading-tight">
              <span className="block font-bold">{plural(ov.runs, 'run')}</span>
              <span className="block text-ink-2">{plural(ov.wickets, 'wicket')}</span>
            </span>
            <span className="flex flex-wrap gap-1.5">
              {ov.badges.map((bg, idx) => (
                <span key={idx} className={`figure inline-flex h-9 min-w-[2.25rem] items-center justify-center px-1 text-lg ${getBallBadgeClasses(bg)}`}>
                  <span aria-hidden="true" className="pt-0.5">{bg}</span><span className="sr-only">{describeBadge(bg)}, </span>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
