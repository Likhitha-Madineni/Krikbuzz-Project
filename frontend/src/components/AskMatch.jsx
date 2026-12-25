import { useEffect, useRef, useState } from 'react';
import { Bot, Mic, MicOff, Send, Sparkles } from 'lucide-react';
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
    scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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

  return (
    <section className="kb-card flex h-[480px] flex-col overflow-hidden border-emerald-500/20" aria-label="Ask the Match AI">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-gradient-to-r from-emerald-950/40 via-obsidian-950/80 to-obsidian-950/80 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-obsidian-950 shadow-emerald">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="flex items-center gap-1.5 font-display text-base font-bold text-white">
              Ask the Match
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            </h2>
            <p className="text-[10px] font-medium text-emerald-300/80">Live match assistant</p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleVoice}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
            listening
              ? 'border-rose-500/50 bg-rose-500/20 text-rose-300 animate-pulse'
              : 'border-slate-700 bg-obsidian-900 text-slate-300 hover:border-emerald-500/50 hover:text-white'
          }`}
          aria-label="Ask by voice"
          title="Voice Ask the Match"
        >
          {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          {listening ? 'Listening' : 'Voice'}
        </button>
      </div>

      {/* Suggested Prompts */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-800/60 bg-obsidian-950/40 px-4 py-2.5">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => ask(q)}
            className="shrink-0 rounded-full border border-slate-700/80 bg-obsidian-900 px-3 py-1 text-[11px] font-medium text-slate-300 transition hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-300"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation Thread */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5" tabIndex={0} role="log" aria-label="Conversation">
        {messages.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="flex justify-end animate-slide-in">
              <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-emerald-500/35 bg-emerald-500/15 break-words px-3.5 py-2 text-sm font-medium text-white">
                {m.text}
              </div>
            </div>
          ) : (
            <div key={m.id} className="flex items-start gap-2.5 animate-slide-in">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
                <Bot className="h-3.5 w-3.5" />
              </div>
              <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-slate-800 bg-obsidian-950/90 px-3.5 py-2.5 text-sm">
                <p className="whitespace-pre-line break-words leading-relaxed text-slate-100">
                  {m.answer}
                </p>
              </div>
            </div>
          )
        )}

        {loading && (
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
              <Bot className="h-3.5 w-3.5" />
            </div>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-slate-800 bg-obsidian-950/90 px-4 py-3">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-typing-dot" />
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-typing-dot [animation-delay:0.15s]" />
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-typing-dot [animation-delay:0.3s]" />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input */}
      <div className="border-t border-slate-800/80 bg-obsidian-950/70 p-3">
        {error && (
          <p role="alert" className="mb-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
            {error}
          </p>
        )}
        <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="flex items-center gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={300}
            placeholder="Ask about score, top scorer, run rate…"
            className="kb-input h-10"
            aria-label="Ask a question about the match"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="kb-btn-primary h-10 w-10 shrink-0 px-0"
            aria-label="Send question"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
