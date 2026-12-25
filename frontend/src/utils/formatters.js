export function formatTime(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

export function getBallBadgeClasses(badge) {
  if (!badge && badge !== 0) return 'bg-slate-800 text-slate-300 border-slate-700';
  const s = String(badge).toUpperCase();
  if (s === 'W') return 'bg-rose-500/20 text-rose-300 border-rose-500/50 ring-1 ring-rose-500/30';
  if (s === '6') return 'bg-emerald-500/25 text-emerald-300 border-emerald-400/60 ring-1 ring-emerald-400/30';
  if (s === '4') return 'bg-sky-500/25 text-sky-300 border-sky-400/60 ring-1 ring-sky-400/30';
  if (s.includes('WD') || s.includes('NB')) return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  if (s === '0') return 'bg-slate-800/80 text-slate-400 border-slate-700/80';
  return 'bg-navy-800 text-slate-100 border-slate-600/80';
}

export function getBallLabel(ball) {
  if (!ball) return '';
  if (ball.isWicket) return 'W';
  if (ball.extraType === 'WIDE') return ball.extrasRuns > 1 ? `${ball.extrasRuns}WD` : 'WD';
  if (ball.extraType === 'NO_BALL') return ball.totalRuns > 1 ? `${ball.totalRuns - 1}NB` : 'NB';
  if (ball.extraType === 'BYE') return `${ball.extrasRuns}B`;
  if (ball.extraType === 'LEG_BYE') return `${ball.extrasRuns}LB`;
  return String(ball.runsOffBat ?? ball.totalRuns ?? 0);
}

export function saveCachedScoreboard(matchId, scoreboard) {
  try {
    localStorage.setItem(`krikbuzz_scoreboard_${matchId}`, JSON.stringify({
      savedAt: new Date().toISOString(),
      scoreboard,
    }));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadCachedScoreboard(matchId) {
  try {
    const raw = localStorage.getItem(`krikbuzz_scoreboard_${matchId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Arrow-key support for tablists and radiogroups: moves to the next option and selects it. */
export function handleArrowKeys(event) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!step) return;
  const options = [...event.currentTarget.querySelectorAll('[role="tab"], [role="radio"]')];
  const index = options.indexOf(document.activeElement);
  if (index === -1) return;
  event.preventDefault();
  const next = options[(index + step + options.length) % options.length];
  next.focus();
  next.click();
}

export function extractApiError(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data;
  if (data && typeof data === 'object' && data.error) {
    return data.error;
  }
  if ((err?.response?.status === 500 && !data) || err?.code === 'ERR_NETWORK' || !err?.response) {
    return 'Unable to connect to the server. Please try again.';
  }
  return err?.message || fallback;
}
