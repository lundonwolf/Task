import { useState } from 'react';
import { TaskList } from './components/TaskList';
import { AIAssistant } from './components/AIAssistant';
import { IntegrationsPanel } from './components/IntegrationsPanel';

type Tab = 'tasks' | 'assistant' | 'connections';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'tasks', label: 'Tasks', icon: '✓' },
  { id: 'assistant', label: 'Assistant', icon: '🤖' },
  { id: 'connections', label: 'Connect', icon: '🔗' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('tasks');

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__brand">
          <span className="app__logo">✓</span>
          <span className="app__title">AI Task Manager</span>
        </div>
      </header>

      <main className="app__main">
        {tab === 'tasks' && <TaskList />}
        {tab === 'assistant' && <AIAssistant />}
        {tab === 'connections' && <IntegrationsPanel />}
      </main>

      <nav className="app__nav">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`nav-btn ${tab === t.id ? 'is-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span className="nav-btn__icon">{t.icon}</span>
            <span className="nav-btn__label">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
