import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';
import { extractApiError, formatTime } from '../utils/formatters';
import UserAvatar from './UserAvatar';

export default function FanChat({ matchId, incomingMessage }) {
  const { isAuthenticated, user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    matchApi.chatList(matchId, 60)
      .then((data) => {
        if (active) setMessages(data.messages || []);
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [matchId]);

  useEffect(() => {
    if (!incomingMessage?.id) return;
    setMessages((prev) => {
      if (prev.some((m) => m.id === incomingMessage.id)) return prev;
      return [...prev, incomingMessage].slice(-100);
    });
  }, [incomingMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  // Drop the previous user's draft and errors when the session changes
  useEffect(() => {
    setText('');
    setError('');
  }, [user?.id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !text.trim() || sending) return;
    setSending(true);
    setError('');
    try {
      const sent = await matchApi.sendChat(matchId, text.trim());
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
      setText('');
    } catch (err) {
      const status = err?.response?.status;
      if (status === 422) {
        setError(`Message not sent. ${extractApiError(err)}`);
      } else if (status === 429) {
        setError('Rate limit reached: maximum 5 messages every 10 seconds.');
      } else {
        setError(extractApiError(err, 'Failed to send message.'));
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="kb-card flex h-[480px] flex-col overflow-hidden" aria-label="Live fan chat">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-obsidian-950/60 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-400">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-white">Live Fan Chat</h2>
            <p className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              AI-moderated · 5 msgs / 10s
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-obsidian-900 px-2.5 py-0.5 text-[10px] font-bold text-slate-300 tabular-nums">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-live" />
          {messages.length}
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3" aria-live="polite" tabIndex={0} role="log" aria-label="Chat messages">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-obsidian-800/70" />)}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <MessageSquare className="h-8 w-8 text-slate-700" />
            <p className="mt-2 text-xs font-semibold text-slate-300">Chat is quiet right now</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Drop the first reaction to the match!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const mine = user && msg.userId === user.id;
            return (
              <div key={msg.id} className={`flex items-start gap-2.5 animate-slide-in ${mine ? 'flex-row-reverse' : ''}`}>
                <UserAvatar name={msg.userName} size="xs" className="mt-0.5" />
                <div
                  className={`max-w-[82%] rounded-2xl border px-3 py-2 text-xs ${
                    mine
                      ? 'rounded-tr-sm border-emerald-500/35 bg-emerald-500/15 text-slate-100'
                      : 'rounded-tl-sm border-slate-800/90 bg-obsidian-950/90 text-slate-200'
                  }`}
                >
                  <div className={`flex items-center gap-2 ${mine ? 'justify-end' : ''}`}>
                    <span className={`font-bold ${mine ? 'text-emerald-300' : 'text-sky-300'}`}>
                      {msg.userName}
                    </span>
                    {msg.userRole?.toLowerCase() === 'admin' && (
                      <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                        ADMIN
                      </span>
                    )}
                    <span className="text-[10px] text-slate-500 tabular-nums">{formatTime(msg.createdAt)}</span>
                  </div>
                  <p className="mt-1 break-words leading-relaxed">{msg.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Footer / Input */}
      <div className="border-t border-slate-800/80 bg-obsidian-950/70 p-3">
        {error && (
          <div
            role="alert"
            className="mb-2.5 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {isAuthenticated ? (
          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              placeholder="React to the match…"
              className="kb-input h-10"
              aria-label="Chat message"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="kb-btn-primary h-10 w-10 shrink-0 px-0"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-obsidian-900/80 px-3 py-2.5 text-center text-xs text-slate-300">
            <Link to="/login" className="font-bold text-emerald-400 hover:underline">Log in</Link> to join live fan chat.
          </div>
        )}
      </div>
    </section>
  );
}
