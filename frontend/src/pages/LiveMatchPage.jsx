import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Bot, MessageSquare, Radio, Sparkles, Target, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMatchStream } from '../hooks/useMatchStream';
import { handleArrowKeys } from '../utils/formatters';
import { showNotification } from '../utils/notifications';
import Scoreboard from '../components/Scoreboard';
import BallFeed from '../components/BallFeed';
import PredictionCard from '../components/PredictionCard';
import Leaderboard from '../components/Leaderboard';
import FanChat from '../components/FanChat';
import AskMatch from '../components/AskMatch';
import AdminControls from '../components/AdminControls';

const SIDE_TABS = [
  { id: 'ask', label: 'Ask AI', icon: Bot },
  { id: 'predict', label: 'Predict', icon: Target },
  { id: 'chat', label: 'Fan Chat', icon: MessageSquare },
];

export default function LiveMatchPage({ notifEnabled }) {
  const { id = 'demo' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin } = useAuth();

  const initialTab = searchParams.get('tab');
  const [sideTab, setSideTab] = useState(
    ['ask', 'predict', 'chat'].includes(initialTab) ? initialTab : 'ask'
  );
  const [mobileView, setMobileView] = useState(
    ['ask', 'predict', 'chat'].includes(initialTab) ? initialTab : 'feed'
  );
  const [predRefresh, setPredRefresh] = useState(0);
  const [incomingChat, setIncomingChat] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (['ask', 'predict', 'chat'].includes(t)) {
      setSideTab(t);
      setMobileView(t);
    }
  }, [searchParams]);

  const selectSideTab = (tabId) => {
    setSideTab(tabId);
    setMobileView(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const handleWicket = useCallback((ball) => {
    showToast(`WICKET! ${ball.batter} (${ball.wicketType || 'out'}) off ${ball.bowler}`, 'wicket');
    if (notifEnabled && 'Notification' in window && Notification.permission === 'granted') {
      showNotification('Krikbuzz Live · WICKET!', {
        body: `${ball.batter} out (${ball.wicketType || 'out'}) off ${ball.bowler} · Score ${ball.scoreboard?.totalRuns}/${ball.scoreboard?.wickets}`,
        icon: '/icon.svg',
        tag: 'wicket',
      });
    }
  }, [notifEnabled, showToast]);

  const handleOverComplete = useCallback((ball) => {
    setPredRefresh((n) => n + 1);
    showToast(`Over ${ball.overNo} complete — predictions scored!`, 'success');
  }, [showToast]);

  // Predictions belong to one run of the match, so reload them when it restarts
  const handleMatchRestart = useCallback(() => {
    setPredRefresh((n) => n + 1);
  }, []);

  const handleChat = useCallback((msg) => {
    setIncomingChat(msg);
  }, []);

  const {
    scoreboard,
    balls,
    summaries,
    wsStatus,
    loading,
    error,
    isOfflineCache,
    replayedCount,
    refresh,
  } = useMatchStream(id, {
    onWicket: handleWicket,
    onOverComplete: handleOverComplete,
    onChatMessage: handleChat,
    onMatchRestart: handleMatchRestart,
  });

  if (loading && !scoreboard) {
    return (
      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-6 sm:px-6">
        <div className="kb-card h-72 animate-pulse" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="kb-card h-[480px] animate-pulse lg:col-span-7" />
          <div className="kb-card h-[480px] animate-pulse lg:col-span-5" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-5 sm:px-6">
      {/* Live Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 animate-pop-in rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xl ${
            toast.tone === 'wicket'
              ? 'border-rose-500/70 bg-rose-950/95 text-rose-100'
              : 'border-emerald-500/60 bg-obsidian-900/95 text-emerald-200'
          }`}
        >
          {toast.message}
        </div>
      )}

      {error && !scoreboard ? (
        <div role="alert" className="kb-card border-rose-500/40 bg-rose-950/20 p-8 text-center">
          <p className="text-sm font-semibold text-rose-200">{error}</p>
          <button type="button" onClick={refresh} className="kb-btn-primary mt-4">Retry</button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Broadcast Scoreboard */}
          <Scoreboard
            scoreboard={scoreboard}
            wsStatus={wsStatus}
            isOfflineCache={isOfflineCache}
            replayedCount={replayedCount}
            onRefresh={refresh}
          />

          {/* Admin Simulator Bar */}
          {isAdmin && (
            <AdminControls
              matchId={id}
              simulatorRunning={scoreboard?.simulatorRunning}
              onActionDone={refresh}
            />
          )}

          {/* G2: AI Innings Summaries */}
          {summaries.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {summaries.map((s) => (
                <div key={s.innings} className="kb-card border-emerald-500/30 bg-gradient-to-br from-emerald-950/25 to-obsidian-900 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                      <Trophy className="h-4 w-4" />
                      Innings {s.innings} AI Summary · {s.battingTeam} {s.totalRuns}/{s.wickets} ({s.oversDisplay})
                    </div>
                    <span className="rounded-md bg-obsidian-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-400">
                      {s.source}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-200">{s.summaryText}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                    {(s.highlights || []).map((h, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Mobile Section Switcher */}
          <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden" role="tablist" aria-label="Match centre sections" onKeyDown={handleArrowKeys}>
            {[
              { id: 'feed', label: 'Ball Feed', icon: Radio },
              ...SIDE_TABS,
            ].map((t) => {
              const Icon = t.icon;
              const active = mobileView === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => (t.id === 'feed' ? setMobileView('feed') : selectSideTab(t.id))}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-500 text-obsidian-950'
                      : 'border border-slate-700 bg-obsidian-900 text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Balanced Broadcast Split Layout */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Main Column: Over-grouped Ball Timeline */}
            <div className={`space-y-3 lg:col-span-7 ${mobileView === 'feed' ? 'block' : 'hidden lg:block'}`}>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                  Ball-by-Ball Commentary
                </h2>
                <span className="rounded-full border border-slate-800 bg-obsidian-900 px-2.5 py-0.5 text-[11px] font-semibold text-slate-400 tabular-nums">
                  {balls.length} deliveries
                </span>
              </div>
              <BallFeed balls={balls} />
            </div>

            {/* Right Sticky Interactive Hub */}
            <div className="space-y-5 lg:sticky lg:top-20 lg:col-span-5 lg:self-start">
              {/* Desktop Tab Bar for right interactive hub */}
              <div className="hidden grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-obsidian-950/90 p-1.5 lg:grid" role="tablist" aria-label="Match tools" onKeyDown={handleArrowKeys}>
                {SIDE_TABS.map((t) => {
                  const Icon = t.icon;
                  const active = sideTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => selectSideTab(t.id)}
                      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition ${
                        active
                          ? 'bg-emerald-500 text-obsidian-950 shadow-emerald'
                          : 'text-slate-300 hover:bg-obsidian-800 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className={mobileView === 'ask' ? 'block' : sideTab === 'ask' ? 'hidden lg:block' : 'hidden'}>
                <AskMatch matchId={id} />
              </div>

              <div className={`space-y-5 ${mobileView === 'predict' ? 'block' : sideTab === 'predict' ? 'hidden lg:block' : 'hidden'}`}>
                <PredictionCard
                  matchId={id}
                  scoreboard={scoreboard}
                  refreshTrigger={predRefresh}
                  onPredicted={() => setPredRefresh((n) => n + 1)}
                />
                <Leaderboard matchId={id} refreshTrigger={predRefresh} />
              </div>

              <div className={mobileView === 'chat' ? 'block' : sideTab === 'chat' ? 'hidden lg:block' : 'hidden'}>
                <FanChat matchId={id} incomingMessage={incomingChat} />
              </div>

              {/* Always show compact Leaderboard under Ask/Chat on desktop so fans track standings live */}
              <div className="hidden lg:block">
                {sideTab !== 'predict' && (
                  <Leaderboard matchId={id} refreshTrigger={predRefresh} />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
