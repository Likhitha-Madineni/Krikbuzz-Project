export function buildWsUrl(matchId, since = 0) {
  const explicitBase = (import.meta.env.VITE_WS_BASE_URL || '').replace(/\/$/, '');
  if (explicitBase) {
    return `${explicitBase}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
  }
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
  if (apiBase) {
    const wsBase = apiBase.replace(/^http/i, 'ws');
    return `${wsBase}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;
}

const openSockets = new Set();

/** Opens a match socket and tracks it until it closes, so logout can disconnect it. */
export function openMatchSocket(matchId, since = 0) {
  const ws = new WebSocket(buildWsUrl(matchId, since));
  openSockets.add(ws);
  ws.addEventListener('close', () => openSockets.delete(ws));
  return ws;
}

/** Live scores are public, so a page that is still open reconnects as a guest. */
export function closeAllMatchSockets() {
  openSockets.forEach((ws) => ws.close(1000, 'Session ended'));
  openSockets.clear();
}
