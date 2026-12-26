import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Bot, MessageSquare, Radio, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMatchStream } from '../hooks/useMatchStream';
import { tidyPlurals } from '../utils/formatters';
import { showNotification } from '../utils/notifications';
import Scoreboard from '../components/Scoreboard';
import BallFeed from '../components/BallFeed';
import PredictionCard from '../components/PredictionCard';
import Leaderboard from '../components/Leaderboard';
import FanChat from '../components/FanChat';
import AskMatch from '../components/AskMatch';
import AdminControls from '../components/AdminControls';
import WhileAway from '../components/WhileAway';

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
    showToast(`Wicket. ${ball.batter} (${ball.wicketType || 'out'}) off ${ball.bowler}`, 'wicket');
    if (notifEnabled && 'Notification' in window && Notification.permission === 'granted') {
      showNotification('Krikbuzz Live · Wicket', {
        body: `${ball.batter} out (${ball.wicketType || 'out'}) off ${ball.bowler} · Score ${ball.scoreboard?.totalRuns}/${ball.scoreboard?.wickets}`,
        icon: '/icon.svg',
        tag: 'wicket',
      });
    }
  }, [notifEnabled, showToast]);

  const handleOverComplete = useCallback((ball) => {
    setPredRefresh((n) => n + 1);
    showToast(`Over ${ball.overNo} complete. Predictions are scored.`, 'success');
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

  // Links such as ?tab=ask open the page at that section
  const isReady = Boolean(scoreboard);
  useEffect(() => {
    if (!isReady) return;
    if (window.matchMedia('(min-width: 1024px)').matches && initialTab) {
      document.getElementById(`section-${initialTab}`)?.scrollIntoView();
    }
    // Only when the page first loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady]);

  const openSection = (tabId) => {
    if (tabId === 'feed') setMobileView('feed');
    else selectSideTab(tabId);
    window.scrollTo({ top: 0 });
  };

  if (loading && !scoreboard) return <ScoreboardSkeleton />;

  if (!scoreboard) {
    return (
      <div className="wrap py-16">
        <div role="alert">
          <h1 className="headline text-4xl sm:text-5xl">This match did not load.</h1>
          <p className="mt-2 text-lg text-ink-2">{error}</p>
        </div>
        <button type="button" onClick={refresh} className="kb-btn-primary mt-5">Retry</button>
      </div>
    );
  }

  const onPhone = (tabId) => (mobileView === tabId ? 'block' : 'hidden lg:block');
  const finished = summaries.filter((s) => s.innings < scoreboard.currentInnings || scoreboard.matchResult);

  return (
    <div className="pb-[64px] lg:pb-0">
      <Scoreboard
        scoreboard={scoreboard}
        wsStatus={wsStatus}
        isOfflineCache={isOfflineCache}
        replayedCount={replayedCount}
        onRefresh={refresh}
        latestBall={balls[0]}
        brief={mobileView !== 'feed'}
      />

      <div className={mobileView === 'ask' ? 'hidden lg:block' : ''}>
        <div className="wrap py-8 lg:py-14">
          <div className={onPhone('feed')}>
            <p className="label !text-orange-ink">Match centre</p>
            <h2 className="headline mt-1 text-[2.5rem] leading-none sm:text-6xl">Every ball, every number.</h2>
          </div>

          <div className="grid grid-cols-1 gap-x-10 lg:mt-7 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className={`min-w-0 max-lg:mt-5 ${onPhone('feed')}`}>
              {finished.map((s) => (
                <section key={s.innings} className="mb-7 bg-paper-deep px-5 py-4" aria-label={`Innings ${s.innings} summary`}>
                  <h3 className="headline text-2xl">{s.battingTeam} made {s.totalRuns}/{s.wickets}</h3>
                  <p className="mt-1 max-w-[64ch] text-ink-2">{tidyPlurals(s.summaryText)}</p>
                  <ul className="mt-2 max-w-[64ch] list-disc space-y-0.5 pl-5 text-ink-2">
                    {(s.highlights || []).map((highlight) => <li key={highlight}>{tidyPlurals(highlight)}</li>)}
                  </ul>
                </section>
              ))}
              <Scoreboard scoreboard={scoreboard} view="card"><BallFeed balls={balls} /></Scoreboard>
            </div>

            <div className="min-w-0 lg:space-y-7">
              <div id="section-predict" className={`scroll-mt-24 ${onPhone('predict')}`}>
                <PredictionCard
                  matchId={id}
                  scoreboard={scoreboard}
                  refreshTrigger={predRefresh}
                  onPredicted={() => setPredRefresh((n) => n + 1)}
                />
              </div>
              <div id="section-chat" className={`scroll-mt-24 border-line lg:border-t lg:pt-5 ${onPhone('chat')}`}>
                <FanChat matchId={id} incomingMessage={incomingChat} />
              </div>
              <div className={`border-line max-lg:mt-8 lg:border-t lg:pt-3 ${onPhone('predict')}`}>
                <Leaderboard matchId={id} refreshTrigger={predRefresh} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="section-ask" className={`scroll-mt-[72px] ${onPhone('ask')}`}><AskMatch matchId={id} /></div>

      {isAdmin && (
        <div className={onPhone('feed')}>
          <AdminControls matchId={id} simulatorRunning={scoreboard?.simulatorRunning} onActionDone={refresh} scoreboard={scoreboard} balls={balls} />
        </div>
      )}

      {/* Phones: match sections within thumb reach */}
      <nav className="studio fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Match sections">
        {[{ id: 'feed', label: 'Match', icon: Radio }, ...SIDE_TABS].map((t) => {
          const Icon = t.icon;
          const active = mobileView === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => openSection(t.id)}
              aria-current={active ? 'true' : undefined}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-1 border-t-[3px] text-xs ${active ? 'border-orange font-bold' : 'border-transparent text-on-coal-2'}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </nav>

      <WhileAway key={id} matchId={id} balls={balls} scoreboard={scoreboard} wsStatus={wsStatus} />

      {toast && (
        <p
          role="status"
          className={`fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-4 right-4 z-50 mx-auto w-fit animate-rise rounded-[3px] px-5 py-3.5 text-center font-bold lg:bottom-6 lg:left-auto lg:right-6 ${
            toast.tone === 'wicket' ? 'bg-red text-on-coal' : 'bg-ice text-ink'
          }`}
        >
          {toast.message}
        </p>
      )}
    </div>
  );
}

export function ScoreboardSkeleton() {
  return (
    <div className="studio" role="status" aria-label="Loading the score">
      <div className="wrap grid min-h-[560px] grid-cols-1 gap-12 py-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          <div className="skeleton h-9 w-64 max-w-full" />
          <div className="skeleton h-40 w-80 max-w-full" />
          <div className="skeleton h-14 w-full" />
          <div className="skeleton h-36 w-full" />
        </div>
        <div className="skeleton hidden h-[440px] lg:block" />
      </div>
    </div>
  );
}
