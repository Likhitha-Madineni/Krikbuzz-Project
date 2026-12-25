import { useState } from 'react';
import { Pause, Play, RotateCcw, Shield, StepForward } from 'lucide-react';
import { matchApi } from '../services/api';
import { extractApiError } from '../utils/formatters';

export default function AdminControls({ matchId, simulatorRunning, onActionDone }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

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

  return (
    <div className="kb-card border-amber-500/35 bg-gradient-to-r from-amber-950/25 via-obsidian-900 to-obsidian-900 px-5 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
          <Shield className="h-4 w-4" />
          Admin Match Simulator
          <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            simulatorRunning ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
          }`}>
            {simulatorRunning ? 'AUTO-LIVE' : 'PAUSED'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => run({ action: 'step' }, 'Next ball')} className="kb-btn-primary h-8 px-3 text-xs">
            <StepForward className="h-3.5 w-3.5" /> Next Ball
          </button>
          <button type="button" disabled={busy} onClick={() => run({ action: 'step', runs: 4 }, 'FOUR')} className="kb-btn-secondary h-8 px-3 text-xs">
            +4
          </button>
          <button type="button" disabled={busy} onClick={() => run({ action: 'step', runs: 6 }, 'SIX')} className="kb-btn-secondary h-8 px-3 text-xs">
            +6
          </button>
          <button type="button" disabled={busy} onClick={() => run({ action: 'step', wicket: true }, 'WICKET')} className="kb-btn-secondary h-8 border-rose-500/40 px-3 text-xs text-rose-300">
            Wicket
          </button>
          <button type="button" disabled={busy} onClick={() => run({ action: 'step', extraType: 'WIDE', runs: 1 }, 'Wide')} className="kb-btn-secondary h-8 px-3 text-xs">
            Wide
          </button>
          {simulatorRunning ? (
            <button type="button" disabled={busy} onClick={() => run({ action: 'pause' }, 'Pause')} className="kb-btn-secondary h-8 px-3 text-xs">
              <Pause className="h-3.5 w-3.5" /> Pause
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => run({ action: 'start' }, 'Start')} className="kb-btn-secondary h-8 px-3 text-xs">
              <Play className="h-3.5 w-3.5" /> Start
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => run({ action: 'reset' }, 'Reset')} className="kb-btn-secondary h-8 px-3 text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>
      {msg && <p className="mt-2 text-[11px] font-medium text-amber-200">{msg}</p>}
    </div>
  );
}
