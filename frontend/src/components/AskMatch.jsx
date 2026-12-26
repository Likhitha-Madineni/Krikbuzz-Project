import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { matchApi } from '../services/api';
import { extractApiError } from '../utils/formatters';

const QUICK_QUESTIONS = [
  'Who is bowling?',
  'Who is on strike?',
  'Who is the top scorer?',
  'What is the current score?',
  'How many wickets have fallen?',
  'What is the current run rate?',
  'Runs in the previous over?',
  'Most boundaries hit?',
];

const WAVE = [5, 7, 14, 6, 17, 7, 6, 10, 15, 5, 6, 9, 13, 5, 6, 9, 14, 6, 7, 11, 6, 16, 8, 5, 12, 7, 14, 6, 9, 5, 11, 7];

/** Voice line above the question box. It moves only while listening or answering. */
function VoiceWave({ active }) {
  return (
    <div className="flex h-8 items-center gap-2 overflow-hidden text-ice" aria-hidden="true">
      {WAVE.map((height, i) => (
        <span
          key={i}
          className={`w-[3px] shrink-0 rounded-full bg-current ${active ? 'animate-talk' : ''}`}
          style={{ height: active ? height * 1.6 : height, animationDelay: `${(i % 7) * 90}ms` }}
        />
      ))}
    </div>
  );
}

/** Lifts the figures out of an answer so it can be scanned. */
function withFigures(text = '') {
  return text.split(/(\d+(?:[./]\d+)?)/).map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-bold tabular-nums">{part}</strong> : part
  );
}

/** The match figures the server sent with an answer. */
function factRows(facts) {
  if (!facts?.score) return [];
  return [
    { metric: 'Current run rate', value: Number(facts.runRate).toFixed(2), context: `${facts.battingTeam} ${facts.score} in ${facts.overs} overs` },
    facts.requiredRunRate != null && { metric: 'Required run rate', value: Number(facts.requiredRunRate).toFixed(2), context: `${facts.runsNeeded} runs off ${facts.ballsRemaining} balls` },
    facts.topScorer && { metric: 'Top scorer', value: facts.topScorer.runs, context: `${facts.topScorer.name}, ${facts.topScorer.balls} balls` },
    facts.topBowler && { metric: 'Best bowling', value: `${facts.topBowler.wickets}/${facts.topBowler.runs}`, context: `${facts.topBowler.name}, ${facts.topBowler.overs} overs` },
  ].filter(Boolean);
}

export default function AskMatch({ matchId }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'ai',
      answer: 'Hi! Ask me anything about this match: who is batting or bowling, the score, top scorer, wickets or run rate. I’ll answer using the live ball-by-ball score.',
    },
  ]);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    // Scrolls the conversation only, never the page
    const list = scrollRef.current?.parentElement;
    list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [messages.length, loading]);

  const ask = async (qText) => {
    const q = (qText ?? question).trim();
    if (!q || loading) return;
    const history = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, text: (m.text ?? m.answer).slice(0, 1000) }));
    const userMsgId = `u-${Date.now()}`;
    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', text: q }]);
    setQuestion('');
    setLoading(true);
    setError('');
    try {
      const res = await matchApi.ask(matchId, q, history);
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'ai', ...res }]);
    } catch (err) {
      setError(extractApiError(err, 'Could not answer right now.'));
    } finally {
      setLoading(false);
    }
  };

  // Bonus: Voice Ask the Match (Web Speech API)
  const toggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);
    setError('');

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        ask(transcript);
      }
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const lastAnswer = [...messages].reverse().find((m) => m.role !== 'user' && !m.isWelcome);

  return (
    <section className="studio" aria-label="Ask the Match AI">
      <div className="wrap grid grid-cols-1 gap-x-12 gap-y-6 py-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:py-14">
        <div className="min-w-0">
          <p className="label hidden !text-ice lg:block">KB Intelligence · Ask the match</p>
          <h2 className="headline text-3xl lg:mt-2 lg:text-[3.4rem] lg:leading-[0.98]"><span className="block">Ask the match.</span> <span className="block">Get the numbers.</span></h2>
          <p className="mt-4 hidden max-w-[44ch] text-on-coal-2 lg:block">
            Answers come from the live ball-by-ball feed, with the figures behind them.
          </p>

          <h3 className="label mt-5 lg:mt-8">Suggested questions</h3>
          <ul className="mt-2 flex gap-2 overflow-x-auto lg:block lg:space-y-2 lg:overflow-visible">
            {QUICK_QUESTIONS.map((q) => (
              <li key={q} className="shrink-0">
                <button
                  type="button"
                  onClick={() => ask(q)}
                  disabled={loading}
                  className="min-h-[46px] w-full whitespace-nowrap rounded-[3px] bg-coal-2 px-3.5 text-left text-[15px] font-semibold transition-colors hover:bg-coal-3 hover:text-ice disabled:opacity-60"
                >
                  {q}
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-center gap-4 lg:mt-8 lg:gap-5">
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={listening}
              aria-label="Ask by voice"
              className={`relative flex h-14 w-14 lg:h-[72px] lg:w-[72px] shrink-0 items-center justify-center rounded-full text-ink transition-colors ${listening ? 'bg-ice' : 'bg-orange hover:bg-[var(--orange-press)]'}`}
            >
              {listening ? <Square className="h-6 w-6 fill-current" aria-hidden="true" /> : <Mic className="h-7 w-7" aria-hidden="true" />}
            </button>
            <div>
              <p className="text-lg font-bold">{listening ? 'Listening' : 'Voice mode'}</p>
              <p className="max-w-[34ch] text-sm text-on-coal-2">
                {listening ? 'Ask about the score, a batter or a bowler.' : 'Speak a question and read the answer with the stats on screen.'}
              </p>
            </div>
          </div>
        </div>

        {/* As tall as the questions beside it; long conversations scroll inside */}
        <div className="relative h-[620px] min-w-0 lg:h-auto lg:min-h-[620px]">
        <div className="absolute inset-0 flex flex-col bg-coal-2 px-5 pb-5 sm:px-7">
          <header className="flex items-start justify-between gap-3 border-b border-coal-3 py-4">
            <div>
              <h3 className="text-lg font-bold leading-tight">Match AI</h3>
              <p className="text-sm text-on-coal-2">
                {lastAnswer?.facts?.battingTeam ? `${lastAnswer.facts.battingTeam} batting · innings ${lastAnswer.facts.innings}` : 'Ready for your question'}
              </p>
            </div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-ice">
              <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" /> Live data
            </p>
          </header>

          <div className="flex-1 space-y-5 overflow-y-auto py-5" tabIndex={0} role="log" aria-label="Conversation">
            {messages.map((m) =>
              m.role === 'user' ? (
                <p key={m.id} className="ml-auto w-fit max-w-[80%] animate-rise break-words rounded-[3px] bg-coal-3 px-4 py-2.5 font-semibold">{m.text}</p>
              ) : (
                <div key={m.id} className="flex animate-rise gap-3.5">
                  <span className="figure flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] bg-orange pt-0.5 text-sm text-ink" aria-hidden="true">KB</span>
                  <div className="min-w-0 flex-1">
                    <p className={`max-w-[60ch] whitespace-pre-line break-words pt-1 leading-relaxed ${m.refused ? 'text-on-coal-2' : ''}`}>{withFigures(m.answer)}</p>
                    {m === lastAnswer && !m.refused && factRows(m.facts).length > 0 && (
                      <>
                        <table className="mt-4 w-full text-sm">
                          <thead>
                            <tr className="border-b border-coal-3 text-xs text-ice">
                              <th scope="col" className="py-2 text-left font-semibold">Metric</th>
                              <th scope="col" className="py-2 pl-3 text-right font-semibold">Value</th>
                              <th scope="col" className="py-2 pl-5 text-left font-semibold">Context</th>
                            </tr>
                          </thead>
                          <tbody>
                            {factRows(m.facts).map((row) => (
                              <tr key={row.metric} className="border-b border-coal-3">
                                <th scope="row" className="py-2 text-left font-semibold">{row.metric}</th>
                                <td className="py-2 pl-3 text-right font-bold tabular-nums">{row.value}</td>
                                <td className="py-2 pl-5">{row.context}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <p className="mt-2 text-sm text-on-coal-2">Source: ball-by-ball feed, {m.facts.overs} overs</p>
                      </>
                    )}
                  </div>
                </div>
              )
            )}
            {loading && <p className="animate-pulse pl-[46px] text-on-coal-2">Reading the match</p>}
            <div ref={scrollRef} />
          </div>

          <div className="border-t border-coal-3 pt-2">
            <VoiceWave active={listening || loading} />
            {error && <p role="alert" className="mb-3 bg-orange-soft px-3.5 py-2.5 text-sm font-semibold text-orange-ink">{error}</p>}
            <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="mt-1 flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={300}
                placeholder="Ask about this match"
                className="kb-input"
                aria-label="Ask a question about the match"
              />
              <button type="submit" disabled={loading || !question.trim()} className="kb-btn-primary shrink-0" aria-label="Send question">Send</button>
            </form>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
