import { useState } from 'react';
import { matchApi } from '../services/api';
import { describeBall, extractApiError } from '../utils/formatters';

export default function AdminControls({ matchId, simulatorRunning, onActionDone, scoreboard, balls = [] }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const run = async (payload, label) => {
    setBusy(true);
    setMsg('');
    try {
      await matchApi.simulate(matchId, payload);
      setMsg(`${label} triggered.`);
      onActionDone?.();
    } catch (err) {
      setMsg(extractApiError(err, 'Admin action failed.'));
    } finally {
      setBusy(false);
    }
  };

  const key = 'inline-flex min-h-[64px] items-center justify-center rounded-[3px] px-3 text-base font-bold transition-colors active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50';
  const dark = `${key} bg-coal-3 hover:bg-line-strong`;
  const striker = scoreboard?.battingCard?.find((b) => b.name === scoreboard.currentStriker);

  return (
    <section className="wrap py-12 lg:py-16" aria-label="Broadcast control room">
      <p className="label !text-orange-ink">Admin · Broadcast control room</p>
      <h2 className="headline mt-1 text-4xl sm:text-5xl">Run the broadcast, ball by ball.</h2>

      <div className="studio mt-6 grid grid-cols-1 gap-x-8 gap-y-8 rounded-[3px] px-5 py-6 sm:px-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <p className="text-sm text-on-coal-2">
            <strong className={`mr-2 font-bold uppercase ${simulatorRunning ? 'text-orange' : 'text-ice'}`}>
              <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-current" aria-hidden="true" />
              {simulatorRunning ? 'On air' : 'Paused'}
            </strong>
            Simulator feed{scoreboard && ` · Over ${scoreboard.overs}`}
          </p>
          <h3 className="label mt-4">Next delivery</h3>
          <p className="headline mt-0.5 text-3xl sm:text-5xl">
            {scoreboard?.currentBowler ? `${scoreboard.currentBowler.split(' ').at(-1)} to ${scoreboard.currentStriker?.split(' ').at(-1)}` : 'First ball'}
          </p>
          <p className="mt-1 text-on-coal-2">
            {scoreboard?.currentStriker && `${scoreboard.currentStriker} on strike, ${striker?.runs ?? 0} off ${striker?.balls ?? 0}`}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button type="button" disabled={busy} onClick={() => run({ action: 'step' }, 'Next ball')} className={`${key} bg-orange text-ink hover:bg-[var(--orange-press)]`}>Next Ball</button>
            <button type="button" disabled={busy} onClick={() => run({ action: 'step', runs: 4 }, 'FOUR')} aria-label="Bowl a four" className={`${dark} figure !text-3xl !text-ice`}>+4</button>
            <button type="button" disabled={busy} onClick={() => run({ action: 'step', runs: 6 }, 'SIX')} aria-label="Bowl a six" className={`${dark} figure !text-3xl !text-orange`}>+6</button>
            <button type="button" disabled={busy} onClick={() => run({ action: 'step', wicket: true }, 'WICKET')} className={`${key} bg-red text-on-coal hover:bg-[#b32a31] sm:col-start-1`}>Wicket</button>
            <button type="button" disabled={busy} onClick={() => run({ action: 'step', extraType: 'WIDE', runs: 1 }, 'Wide')} className={dark}>Wide</button>
            {simulatorRunning ? (
              <button type="button" disabled={busy} onClick={() => run({ action: 'pause' }, 'Pause')} className={dark}>Pause</button>
            ) : (
              <button type="button" disabled={busy} onClick={() => run({ action: 'start' }, 'Start')} className={dark}>Start</button>
            )}
            <button type="button" disabled={busy} onClick={() => setConfirmReset(true)} aria-expanded={confirmReset} className={`${dark} text-on-coal-2`}>Reset</button>
          </div>

          {confirmReset && (
            <div role="alertdialog" aria-label="Confirm reset" className="mt-4 flex animate-rise flex-wrap items-center gap-3 border border-orange px-4 py-3">
              <p className="mr-auto">Start again from 0/0? The score and open predictions are cleared.</p>
              <button type="button" onClick={() => setConfirmReset(false)} className="kb-btn-secondary">Keep playing</button>
              <button type="button" disabled={busy} onClick={() => { setConfirmReset(false); run({ action: 'reset' }, 'Reset'); }} className="kb-btn-primary">Reset match</button>
            </div>
          )}
          <p role="status" className="mt-3 min-h-[1.5rem] text-sm text-on-coal-2">{busy ? 'Sending' : msg}</p>
        </div>

        <div className="border-coal-3 max-lg:border-t max-lg:pt-5 lg:border-l lg:pl-7">
          <h3 className="label">Event log</h3>
          <ol className="mt-2 space-y-3.5">
            {balls.slice(0, 6).map((ball) => (
              <li key={ball.seq} className="flex animate-rise gap-3 text-[15px] font-semibold">
                <span className="w-9 shrink-0 tabular-nums text-ice">{ball.overNotation}</span>
                <span><span className="uppercase">{describeBall(ball)}</span> · {ball.batter.split(' ').at(-1)}</span>
              </li>
            ))}
            {balls.length === 0 && <li className="text-on-coal-2">Nothing bowled yet</li>}
          </ol>
        </div>
      </div>
      <p className="mt-4 text-sm text-ink-2">Every button updates the live scoreboard, the commentary and the AI answers on every open screen.</p>
    </section>
  );
}
