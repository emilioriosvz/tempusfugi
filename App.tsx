
import { useState } from 'react';
import { Session, TimerSettings, DEFAULT_SETTINGS } from './types.js';
import PomodoroTimer from './components/PomodoroTimer.js';
import StatsDashboard from './components/StatsDashboard.js';
import SessionHistory from './components/SessionHistory.js';
import SettingsPanel from './components/SettingsPanel.js';
import { usePersistentState } from './hooks/usePersistentState.js';

const STORAGE_KEYS = {
  sessions: 'pomo_sessions',
  settings: 'pomo_settings',
} as const;

const TABS = [
  { id: 'timer', icon: 'fa-stopwatch', label: 'Timer' },
  { id: 'stats', icon: 'fa-chart-simple', label: 'Stats' },
  { id: 'history', icon: 'fa-list-ul', label: 'History' },
  { id: 'settings', icon: 'fa-gear', label: 'Settings' },
] as const;

type AppTab = typeof TABS[number]['id'];

const parseSessions = (raw: string) => {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Session[]) : [];
  } catch {
    return [];
  }
};

const parseSettings = (raw: string) => {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(parsed as Partial<TimerSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

const App = () => {
  const [sessions, setSessions] = usePersistentState<Session[]>(STORAGE_KEYS.sessions, [], {
    deserialize: parseSessions,
  });
  const [settings, setSettings] = usePersistentState<TimerSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS, {
    deserialize: parseSettings,
  });
  const [activeTab, setActiveTab] = useState<AppTab>('timer');

  const handleSessionComplete = (session: Session) => {
    setSessions(prev => [session, ...prev]);
  };

  const handleClearSessions = () => {
    setSessions([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-rose-500 rounded-lg flex items-center justify-center text-white">
              <i className="fas fa-clock"></i>
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight hidden sm:block">PomoTag</h1>
          </div>
          <nav className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            {TABS.map((tab) => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === tab.id ? 'bg-white shadow-sm text-rose-600' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <i className={`fas ${tab.icon}`}></i>
                <span className="hidden xs:inline capitalize">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-8">
        <div className={activeTab === 'timer' ? 'animate-in fade-in duration-500' : 'hidden'} aria-hidden={activeTab !== 'timer'}>
          <PomodoroTimer settings={settings} onComplete={handleSessionComplete} />
        </div>

        {activeTab === 'stats' && (
          <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <StatsDashboard sessions={sessions} />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <SessionHistory sessions={sessions} onClear={handleClearSessions} />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <SettingsPanel settings={settings} onSettingsChange={setSettings} />
          </div>
        )}
      </main>

      <footer className="py-8 text-center text-slate-400 text-sm border-t border-slate-100 mt-auto">
        <p>© {new Date().getFullYear()} PomoTag. Work smart, stay balanced.</p>
      </footer>
    </div>
  );
};

export default App;
