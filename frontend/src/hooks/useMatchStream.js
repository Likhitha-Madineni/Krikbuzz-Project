import { useCallback, useEffect, useRef, useState } from 'react';
import { matchApi } from '../services/api';
import { openMatchSocket } from '../services/websocket';
import { loadCachedScoreboard, saveCachedScoreboard } from '../utils/formatters';

/**
 * Manages live match state, WebSocket fan-out, and seamless reconnect replay.
 * Tracks `lastSeqRef` so every reconnect passes ?since=<lastSeq> and catches up with zero missed balls.
 */
export function useMatchStream(matchId, { onWicket, onOverComplete, onChatMessage, onMatchRestart } = {}) {
  const [scoreboard, setScoreboard] = useState(() => loadCachedScoreboard(matchId)?.scoreboard || null);
  const [balls, setBalls] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [wsStatus, setWsStatus] = useState('connecting'); // connecting | live | reconnecting | offline
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isOfflineCache, setIsOfflineCache] = useState(false);
  const [replayedCount, setReplayedCount] = useState(0);

  const lastSeqRef = useRef(0);
  const seenSeqsRef = useRef(new Set());
  const loopRef = useRef(null); // which run of the match is on screen
  const callbacksRef = useRef({ onWicket, onOverComplete, onChatMessage, onMatchRestart });
  callbacksRef.current = { onWicket, onOverComplete, onChatMessage, onMatchRestart };

  const applyBallEvent = useCallback((event, isLiveTick = false) => {
    if (!event || typeof event.seq !== 'number') return;
    if (seenSeqsRef.current.has(event.seq)) return;

    // First ball of a new run of the match: the balls on screen belong to the previous one
    const loop = event.scoreboard?.loopCount;
    if (loop && loopRef.current && loop > loopRef.current) {
      setBalls([]);
      setSummaries([]);
      callbacksRef.current.onMatchRestart?.();
    }
    if (loop) loopRef.current = loop;

    seenSeqsRef.current.add(event.seq);
    if (event.seq > lastSeqRef.current) {
      lastSeqRef.current = event.seq;
    }

    setBalls((prev) => {
      const merged = [event, ...prev.filter((b) => b.seq !== event.seq)];
      merged.sort((a, b) => b.seq - a.seq);
      return merged.slice(0, 120);
    });

    if (event.scoreboard) {
      setScoreboard(event.scoreboard);
      saveCachedScoreboard(matchId, event.scoreboard);
      setIsOfflineCache(false);
    }

    if (isLiveTick) {
      if (event.isWicket) {
        callbacksRef.current.onWicket?.(event);
      }
      if (event.isLegal && event.ballInOver === 6) {
        callbacksRef.current.onOverComplete?.(event);
      }
    }
  }, [matchId]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ballsData, summariesData] = await Promise.all([
        matchApi.ballsSince(matchId, 0),
        matchApi.summaries(matchId).catch(() => ({ summaries: [] })),
      ]);

      const list = Array.isArray(ballsData.balls) ? ballsData.balls : [];
      const fetchedSeq = Math.max(ballsData.lastSeq || 0, ...list.map((b) => b.seq));
      list.forEach((b) => seenSeqsRef.current.add(b.seq));

      // Keep balls that arrived over the WebSocket while this request was in flight
      setBalls((prev) => [...prev.filter((b) => b.seq > fetchedSeq), ...list]
        .sort((a, b) => b.seq - a.seq)
        .slice(0, 120));

      if (ballsData.scoreboard && fetchedSeq >= lastSeqRef.current) {
        loopRef.current = ballsData.scoreboard.loopCount;
        setScoreboard(ballsData.scoreboard);
        saveCachedScoreboard(matchId, ballsData.scoreboard);
      }
      lastSeqRef.current = Math.max(lastSeqRef.current, fetchedSeq);
      setSummaries(summariesData.summaries || []);
      setIsOfflineCache(false);
    } catch (err) {
      const cached = loadCachedScoreboard(matchId);
      if (cached?.scoreboard) {
        setScoreboard(cached.scoreboard);
        setIsOfflineCache(true);
        setError('Offline mode: showing last cached scorecard.');
      } else {
        setError(err?.response?.data?.error || 'Could not load match data from server.');
      }
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    let cancelled = false;
    let ws = null;
    let reconnectTimer = null;
    let pingTimer = null;
    let retryAttempt = 0;

    // Sequence numbers are per match, so start clean when the page switches match
    lastSeqRef.current = 0;
    loopRef.current = null;
    seenSeqsRef.current.clear();
    setBalls([]);

    const connect = () => {
      if (cancelled) return;
      const since = lastSeqRef.current;
      setWsStatus(retryAttempt === 0 ? 'connecting' : 'reconnecting');

      try {
        ws = openMatchSocket(matchId, since);
      } catch {
        setWsStatus('offline');
        reconnectTimer = setTimeout(connect, 2500);
        return;
      }

      let liveEstablishedAt = 0;

      ws.onopen = () => {
        if (cancelled) return;
        retryAttempt = 0;
        liveEstablishedAt = Date.now();
        setWsStatus('live');
        pingTimer = setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) {
            ws.send('ping');
          }
        }, 25000);
      };

      ws.onmessage = (msg) => {
        if (cancelled) return;
        try {
          const data = JSON.parse(msg.data);
          if (data.type === 'ball') {
            const isRecent = Date.now() - liveEstablishedAt > 600;
            if (!isRecent && data.seq > since) {
              setReplayedCount((c) => c + 1);
            }
            applyBallEvent(data, isRecent);
          } else if (data.type === 'commentary') {
            setBalls((prev) =>
              prev.map((b) =>
                b.seq === data.seq
                  ? { ...b, commentary: data.commentary, commentarySource: data.source }
                  : b
              )
            );
          } else if (data.type === 'chat') {
            callbacksRef.current.onChatMessage?.(data);
          } else if (data.type === 'innings_summary' && data.summary) {
            setSummaries((prev) => [
              ...prev.filter((s) => s.innings !== data.summary.innings),
              data.summary,
            ].sort((a, b) => a.innings - b.innings));
          } else if (data.type === 'match_reset') {
            setBalls([]);
            setSummaries([]);
            callbacksRef.current.onMatchRestart?.();
            loadInitial();
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        clearInterval(pingTimer);
        if (cancelled) return;
        setWsStatus('reconnecting');
        retryAttempt += 1;
        const delay = Math.min(1000 * Math.pow(1.5, retryAttempt), 8000);
        reconnectTimer = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        if (ws?.readyState === WebSocket.OPEN) ws.close();
      };
    };

    loadInitial().then(() => {
      if (!cancelled) connect();
    });

    return () => {
      cancelled = true;
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      if (ws) ws.close();
    };
  }, [matchId, applyBallEvent, loadInitial]);

  return {
    scoreboard,
    balls,
    summaries,
    wsStatus,
    loading,
    error,
    isOfflineCache,
    replayedCount,
    lastSeq: lastSeqRef.current,
    refresh: loadInitial,
  };
}
