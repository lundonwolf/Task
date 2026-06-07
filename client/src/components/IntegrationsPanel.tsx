import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTaskStore } from '../store/useTaskStore';
import type { IntegrationStatus, SuggestedTask } from '../types';

interface Statuses {
  gmail: IntegrationStatus;
  calendar: IntegrationStatus;
}

export function IntegrationsPanel() {
  const addSuggested = useTaskStore((s) => s.addSuggested);
  const [status, setStatus] = useState<Statuses | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gmailSug, setGmailSug] = useState<SuggestedTask[]>([]);
  const [calSug, setCalSug] = useState<SuggestedTask[]>([]);

  useEffect(() => {
    api
      .integrationStatus()
      .then(setStatus)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load status'))
      .finally(() => setLoading(false));
  }, []);

  async function loadGmail() {
    const { suggestions } = await api.gmailSuggestions();
    setGmailSug(suggestions);
  }
  async function loadCalendar() {
    const { suggestions } = await api.calendarSuggestions();
    setCalSug(suggestions);
  }

  function add(s: SuggestedTask, from: 'gmail' | 'calendar') {
    addSuggested({ ...s, source: from });
    if (from === 'gmail') setGmailSug((p) => p.filter((x) => x !== s));
    else setCalSug((p) => p.filter((x) => x !== s));
  }

  return (
    <section className="panel">
      <h2 className="panel__heading">Connections</h2>
      <p className="panel__sub">
        Connect Gmail and your calendars so the assistant can turn messages and events into tasks.
      </p>

      {error && <div className="assistant__error">⚠️ {error}</div>}

      <IntegrationCard
        icon="📧"
        name="Gmail"
        status={status?.gmail}
        loading={loading}
        onLoadSuggestions={loadGmail}
        suggestions={gmailSug}
        onAdd={(s) => add(s, 'gmail')}
      />

      <IntegrationCard
        icon="📅"
        name="Google Calendar"
        status={status?.calendar}
        loading={loading}
        onLoadSuggestions={loadCalendar}
        suggestions={calSug}
        onAdd={(s) => add(s, 'calendar')}
      />

      <p className="panel__footnote">
        Backend OAuth is scaffolded — add your Google credentials in <code>server/.env</code> to go
        live. Until then, “Find tasks” returns sample data so you can see the flow.
      </p>
    </section>
  );
}

function IntegrationCard({
  icon,
  name,
  status,
  loading,
  onLoadSuggestions,
  suggestions,
  onAdd,
}: {
  icon: string;
  name: string;
  status?: IntegrationStatus;
  loading: boolean;
  onLoadSuggestions: () => Promise<void>;
  suggestions: SuggestedTask[];
  onAdd: (s: SuggestedTask) => void;
}) {
  const [busy, setBusy] = useState(false);
  const connected = status?.connected;

  return (
    <div className="integration">
      <div className="integration__head">
        <span className="integration__icon">{icon}</span>
        <div className="integration__info">
          <div className="integration__name">{name}</div>
          <div className="integration__status">
            {loading
              ? 'Checking…'
              : connected
              ? `Connected${status?.email ? ` · ${status.email}` : ''}`
              : 'Not connected'}
          </div>
        </div>
        <div className="integration__actions">
          {!connected && (
            <a className="btn btn--primary btn--sm" href={api.connectGoogleUrl()}>
              Connect
            </a>
          )}
          <button
            className="btn btn--ghost btn--sm"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onLoadSuggestions();
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? '…' : connected ? 'Find tasks' : 'Find tasks (sample)'}
          </button>
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="suggestions">
          {suggestions.map((s, i) => (
            <div key={i} className="suggestion">
              <div className="suggestion__text">
                <strong>{s.title}</strong>
                {s.notes && <span className="suggestion__notes">{s.notes}</span>}
              </div>
              <button className="btn btn--primary btn--sm" onClick={() => onAdd(s)}>
                + Add
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
