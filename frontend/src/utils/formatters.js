export function formatTime(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

export function getBallBadgeClasses(badge) {
  if (!badge && badge !== 0) return 'bg-coal-3 text-on-coal-2';
  const s = String(badge).toUpperCase();
  if (s === 'W') return 'bg-red text-on-coal';
  if (s === '6') return 'bg-orange text-ink';
  if (s === '4') return 'bg-coal-3 text-ice';
  if (s === '0') return 'bg-coal-3 text-on-coal-2';
  return 'bg-coal-3 text-on-coal';
}

/** "1 run", "2 runs". */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** Spoken form of a badge, for screen readers. */
export function describeBadge(badge) {
  const text = String(badge ?? '');
  if (text === 'W') return 'wicket';
  if (text === '0') return 'no run';
  const count = parseInt(text, 10) || 1;
  if (/WD$/.test(text)) return plural(count, 'wide');
  if (/NB$/.test(text)) return 'no-ball';
  if (/LB$/.test(text)) return plural(count, 'leg bye');
  if (/B$/.test(text)) return plural(count, 'bye');
  return plural(count, 'run');
}

/** "1 run(s)" becomes "1 run", "3 run(s)" becomes "3 runs". */
export function tidyPlurals(text = '') {
  return text.replace(/(\d+)( [\w-]+(?: [\w-]+)?)\(s\)/g, (_, count, word) => `${count}${word}${count === '1' ? '' : 's'}`);
}

/** Short name of what happened: "Four", "2 runs", "Wide". */
export function describeBall(ball) {
  if (!ball) return '';
  if (ball.isWicket) return 'Wicket';
  if (ball.extraType === 'WIDE') return ball.extrasRuns > 1 ? `${ball.extrasRuns} wides` : 'Wide';
  if (ball.extraType === 'NO_BALL') return 'No-ball';
  if (ball.extraType === 'BYE') return plural(ball.extrasRuns, 'bye');
  if (ball.extraType === 'LEG_BYE') return plural(ball.extrasRuns, 'leg bye');
  if (ball.runsOffBat === 6) return 'Six';
  if (ball.runsOffBat === 4) return 'Four';
  if (ball.runsOffBat === 0) return 'Dot';
  return plural(ball.runsOffBat, 'run');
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
