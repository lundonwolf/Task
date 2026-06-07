import { useRef, useState } from 'react';
import { api } from '../lib/api';
import { useTaskStore } from '../store/useTaskStore';
import type { ChatMessage, SuggestedTask } from '../types';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

const STARTERS = [
  'What should I focus on today?',
  'Break my biggest task into steps',
  'Summarize my open tasks',
];

export function AIAssistant() {
  const tasks = useTaskStore((s) => s.tasks);
  const addSuggested = useTaskStore((s) => s.addSuggested);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedTask[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    setError(null);
    const userMsg: ChatMessage = { id: uid(), role: 'user', content, createdAt: new Date().toISOString() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await api.chat(
        next.map((m) => ({ role: m.role, content: m.content })),
        tasks
      );
      setMessages((prev) => [
        ...prev,
        { id: uid(), role: 'assistant', content: res.reply, createdAt: new Date().toISOString() },
      ]);
      setSuggestions(res.suggestedTasks ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
      requestAnimationFrame(() => listRef.current?.scrollTo({ top: 1e9, behavior: 'smooth' }));
    }
  }

  function accept(s: SuggestedTask) {
    addSuggested(s);
    setSuggestions((prev) => prev.filter((x) => x !== s));
  }

  return (
    <section className="panel assistant">
      <div className="assistant__messages" ref={listRef}>
        {messages.length === 0 && (
          <div className="empty">
            <div className="empty__emoji">🤖</div>
            <p>Your AI task assistant</p>
            <p className="empty__hint">
              Ask it to plan your day, break down tasks, or turn emails and events into to-dos.
            </p>
            <div className="assistant__starters">
              {STARTERS.map((s) => (
                <button key={s} className="chip" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`bubble bubble--${m.role}`}>
            {m.content}
          </div>
        ))}

        {loading && <div className="bubble bubble--assistant bubble--typing">Thinking…</div>}
        {error && <div className="assistant__error">⚠️ {error}</div>}

        {suggestions.length > 0 && (
          <div className="suggestions">
            <div className="suggestions__title">Suggested tasks</div>
            {suggestions.map((s, i) => (
              <div key={i} className="suggestion">
                <div className="suggestion__text">
                  <strong>{s.title}</strong>
                  {s.notes && <span className="suggestion__notes">{s.notes}</span>}
                </div>
                <button className="btn btn--primary btn--sm" onClick={() => accept(s)}>
                  + Add
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        className="assistant__input"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          type="text"
          placeholder="Ask your assistant…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button className="btn btn--primary" type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
