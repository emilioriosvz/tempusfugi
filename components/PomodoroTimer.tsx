
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { TimerMode, Session, DEFAULT_TAGS, Tag, TimerSettings } from '../types.js';

interface PomodoroTimerProps {
  settings: TimerSettings;
  onComplete: (session: Session) => void;
}

const PomodoroTimer = ({ settings, onComplete }: PomodoroTimerProps) => {
  const [mode, setMode] = useState<TimerMode>(TimerMode.WORK);
  const [timeLeft, setTimeLeft] = useState(settings.workDuration * 60);
  const [isActive, setIsActive] = useState(false);
  const [selectedTag, setSelectedTag] = useState<Tag>(DEFAULT_TAGS[0]);
  const [shortBreakCount, setShortBreakCount] = useState(0);
  
  const timerRef = useRef<number | null>(null);

  // Request notification permission on mount
  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const sendSystemNotification = useCallback((title: string, body: string) => {
    if (Notification.permission === 'granted') {
      const icon = new URL('./icon.png', window.location.href).toString();
      new Notification(title, { body, icon });
    }
  }, []);

  const getDuration = useCallback((m: TimerMode) => {
    switch (m) {
      case TimerMode.WORK: return settings.workDuration * 60;
      case TimerMode.SHORT_BREAK: return settings.shortBreakDuration * 60;
      case TimerMode.LONG_BREAK: return settings.longBreakDuration * 60;
      default: return 25 * 60;
    }
  }, [settings]);

  useEffect(() => {
    if (!isActive) {
      setTimeLeft(getDuration(mode));
    }
  }, [settings, mode, getDuration]);

  const switchMode = useCallback((newMode: TimerMode) => {
    setIsActive(false);
    setMode(newMode);
    setTimeLeft(getDuration(newMode));
  }, [getDuration]);

  const handleTimerComplete = useCallback(() => {
    setIsActive(false);
    if (timerRef.current) clearInterval(timerRef.current);
    
    onComplete({
      id: crypto.randomUUID(),
      tag: selectedTag.name,
      duration: Math.floor(getDuration(mode) / 60),
      timestamp: Date.now(),
      mode,
    });

    // Alert Sound
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audio.play().catch(() => {});

    // Determine next mode and send notification
    let nextMode: TimerMode;
    let notificationTitle: string;
    let notificationBody: string;

    if (mode === TimerMode.WORK) {
      if (shortBreakCount >= 3) {
        setShortBreakCount(0);
        nextMode = TimerMode.LONG_BREAK;
        notificationTitle = "Work session finished!";
        notificationBody = "Time for a well-deserved Long Break.";
      } else {
        setShortBreakCount(prev => prev + 1);
        nextMode = TimerMode.SHORT_BREAK;
        notificationTitle = "Work session finished!";
        notificationBody = `Take a short break. Break ${shortBreakCount + 1} of 3.`;
      }
    } else {
      nextMode = TimerMode.WORK;
      notificationTitle = "Break is over!";
      notificationBody = "Time to get back to work. Stay focused!";
    }

    sendSystemNotification(notificationTitle, notificationBody);
    switchMode(nextMode);
  }, [mode, onComplete, selectedTag, shortBreakCount, switchMode, getDuration, sendSystemNotification]);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft <= 0 && isActive) {
      handleTimerComplete();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, timeLeft, handleTimerComplete]);

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(getDuration(mode));
  };

  const sendStatusBarUpdate = useCallback((payload: { time: string; mode: TimerMode; isActive: boolean }) => {
    const electron = (window as any).require?.('electron');
    if (!electron?.ipcRenderer) return;
    electron.ipcRenderer.send('timer:update', payload);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const totalDuration = getDuration(mode);
  const progress = ((totalDuration - timeLeft) / totalDuration) * 100;
  const formattedTime = formatTime(timeLeft);

  useEffect(() => {
    sendStatusBarUpdate({ time: formattedTime, mode, isActive });
  }, [formattedTime, mode, isActive, sendStatusBarUpdate]);

  return (
    <div className="flex flex-col items-center">
      {/* Cycle Indicator */}
      <div className="mb-6 flex gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <div 
            key={step}
            className={`w-8 h-1.5 rounded-full transition-colors ${
              step <= shortBreakCount ? 'bg-rose-500' : 'bg-slate-200'
            } ${step === 4 ? 'w-12 border border-slate-300' : ''}`}
            title={step === 4 ? "Next: Long Break" : `Short Break ${step}`}
          />
        ))}
      </div>

      {/* Mode Selector */}
      <div className="flex bg-slate-200 p-1 rounded-xl mb-12">
        {Object.values(TimerMode).map(m => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              mode === m ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {m === TimerMode.WORK ? 'Work' : m === TimerMode.SHORT_BREAK ? 'Short' : 'Long'}
          </button>
        ))}
      </div>

      {/* Timer Display */}
      <div className="relative w-72 h-72 md:w-80 md:h-80 flex items-center justify-center">
        <svg className="absolute inset-0 w-full h-full -rotate-90">
          <circle
            cx="50%"
            cy="50%"
            r="45%"
            className="stroke-slate-100 fill-none"
            strokeWidth="8"
          />
          <circle
            cx="50%"
            cy="50%"
            r="45%"
            className={`fill-none transition-all duration-1000 ${
              mode === TimerMode.WORK ? 'stroke-rose-500' : 'stroke-emerald-500'
            }`}
            strokeWidth="8"
            strokeDasharray="282.7%"
            strokeDashoffset={`${282.7 - (progress * 2.827)}%`}
            strokeLinecap="round"
          />
        </svg>
        <div className="text-center z-10">
          <span className="text-6xl md:text-7xl font-black text-slate-800 tabular-nums">
            {formattedTime}
          </span>
          <p className="text-slate-400 font-medium mt-2 uppercase tracking-widest text-xs">
            {isActive ? 'Focusing...' : 'Paused'}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-6 mt-12">
        <button
          onClick={resetTimer}
          className="w-12 h-12 rounded-full border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all flex items-center justify-center"
          title="Reset"
        >
          <i className="fas fa-redo"></i>
        </button>
        <button
          onClick={toggleTimer}
          className={`w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl shadow-xl transition-transform active:scale-95 ${
            mode === TimerMode.WORK ? 'bg-rose-500 hover:bg-rose-600' : 'bg-emerald-500 hover:bg-emerald-600'
          }`}
        >
          <i className={`fas ${isActive ? 'fa-pause' : 'fa-play ml-1'}`}></i>
        </button>
        <button
          onClick={handleTimerComplete}
          className="w-12 h-12 rounded-full border border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all flex items-center justify-center"
          title="Skip"
        >
          <i className="fas fa-step-forward"></i>
        </button>
      </div>

      {/* Tag Selection */}
      <div className="mt-16 w-full max-w-sm">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 block text-center">
          Current Activity Tag
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {DEFAULT_TAGS.map(tag => (
            <button
              key={tag.id}
              onClick={() => setSelectedTag(tag)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all text-sm font-medium ${
                selectedTag.id === tag.id
                  ? 'border-slate-800 bg-slate-800 text-white'
                  : 'border-slate-100 bg-white text-slate-600 hover:border-slate-200'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${tag.color}`}></span>
              {tag.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PomodoroTimer;
