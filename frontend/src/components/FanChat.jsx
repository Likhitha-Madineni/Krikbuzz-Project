import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { matchApi } from '../services/api';
import { extractApiError, formatTime } from '../utils/formatters';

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
    // Scrolls the chat only, never the page
    const list = bottomRef.current?.parentElement;
    list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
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
    <section aria-label="Live fan chat">
      <h2 className="label">Fan chat · {messages.length} {messages.length === 1 ? 'message' : 'messages'}</h2>

      <div className="mt-2 max-h-[340px] overflow-y-auto" aria-live="polite" tabIndex={0} role="log" aria-label="Chat messages">
        {loading ? (
          <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-10" />)}</div>
        ) : messages.length === 0 ? (
          <p className="py-2 text-ink-2">No messages yet. Say something about the match.</p>
        ) : (
          messages.map((msg) => {
            const mine = user && msg.userId === user.id;
            return (
              <p key={msg.id} className={`animate-rise break-words py-1.5 text-[15px] leading-snug text-ink-2 ${mine ? 'bg-orange-soft px-2' : ''}`}>
                <strong className="mr-1.5 font-bold text-ink">
                  {mine ? 'You' : msg.userName}{msg.userRole?.toLowerCase() === 'admin' && ' (admin)'}
                </strong>
                {msg.text}
                <span className="ml-2 whitespace-nowrap text-xs tabular-nums text-ink-3">{formatTime(msg.createdAt)}</span>
              </p>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && <p role="alert" className="mt-3 bg-orange-soft px-3.5 py-2.5 text-sm font-semibold text-orange-ink">{error}</p>}
      {isAuthenticated ? (
        <form onSubmit={handleSend} className="mt-3 flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Say something about this over"
            className="kb-input"
            aria-label="Chat message"
          />
          <button type="submit" disabled={sending || !text.trim()} className="kb-btn-dark shrink-0" aria-label="Send message">Send</button>
        </form>
      ) : (
        <p className="mt-3 bg-paper-deep px-3 py-3 text-[15px]"><Link to="/login" className="kb-link -my-3 inline-flex min-h-[44px] items-center">Log in</Link> to join live fan chat.</p>
      )}
    </section>
  );
}
