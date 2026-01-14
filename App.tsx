
import React, { useState, useEffect } from 'react';
import { TimerMode, Session, TimerSettings, DEFAULT_SETTINGS } from './types.js';
import PomodoroTimer from './components/PomodoroTimer.js';
import StatsDashboard from './components/StatsDashboard.js';
import SessionHistory from './components/SessionHistory.js';
import SettingsPanel from './components/SettingsPanel.js';

const App = () => {
  const [sessions, setSessions] = useState<Session[]>(() => {
    const saved = localStorage.getItem('pomo_sessions');
    return saved ? JSON.parse(saved) : [];
  });

  const [settings, setSettings] = useState<TimerSettings>(() => {
    const saved = localStorage.getItem('pomo_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  const [activeTab, setActiveTab] = useState<'timer' | 'stats' | 'history' | 'settings'>('timer');

  useEffect(() => {
    localStorage.setItem('pomo_sessions', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem('pomo_settings', JSON.stringify(settings));
  }, [settings]);

  const handleSessionComplete = (session: Session) => {
    setSessions(prev => [session, ...prev]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-white sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-rose-500 rounded-lg flex items-center justify-center text-white">
              <i className="fas fa-clock"></i>
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight hidden sm:block">PomoTag</h1>
          </div>
          <nav className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            {[
              { id: 'timer', icon: 'fa-stopwatch', label: 'Timer' },
              { id: 'stats', icon: 'fa-chart-simple', label: 'Stats' },
              { id: 'history', icon: 'fa-list-ul', label: 'History' },
              { id: 'settings', icon: 'fa-gear', label: 'Settings' }
            ].map((tab) => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === tab.id ? 'bg-white shadow-sm text-rose-600' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <i className={`fas ${tab.icon}`}></i>
                <span className="hidden xs:inline capitalize">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-8">
        {activeTab === 'timer' && (
          <div className="animate-in fade-in duration-500">
            <PomodoroTimer settings={settings} onComplete={handleSessionComplete} />
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <StatsDashboard sessions={sessions} />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <SessionHistory sessions={sessions} onClear={() => setSessions([])} />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <SettingsPanel settings={settings} onSettingsChange={setSettings} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 text-sm border-t border-slate-100 mt-auto">
        <p>© {new Date().getFullYear()} PomoTag. Work smart, stay balanced.</p>
      </footer>
    </div>
  );
};

export default App;
