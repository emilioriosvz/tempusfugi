import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Session, Tag, TimerMode, TimerSettings } from '../types.js';

interface PomodoroTimerProps {
  settings: TimerSettings;
  tags: Tag[];
  onComplete: (session: Session) => void;
}

type StatusBarPayload = {
  time: string;
  mode: TimerMode;
  isActive: boolean;
};

const WORK_SESSIONS_PER_LONG_BREAK = 4;
const SHORT_BREAKS_BEFORE_LONG = WORK_SESSIONS_PER_LONG_BREAK - 1;
const CYCLE_STEPS = Array.from({ length: WORK_SESSIONS_PER_LONG_BREAK }, (_, index) => index + 1);
const CIRCLE_CIRCUMFERENCE = 282.7;
const ALERT_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';
const STATUS_UPDATE_CHANNEL = 'timer:update';
const END_SESSION_CONFIRM_MESSAGE = 'Finish the current session and save the elapsed time before switching?';
const FALLBACK_TAG: Tag = { id: 'fallback', name: 'Focus', color: 'bg-slate-500' };

const MODE_LABELS: Record<TimerMode, string> = {
  [TimerMode.WORK]: 'Work',
  [TimerMode.SHORT_BREAK]: 'Short',
  [TimerMode.LONG_BREAK]: 'Long',
};

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

const buildSession = (mode: TimerMode, tag: Tag, durationMinutes: number): Session => ({
  id: crypto.randomUUID(),
  tag: tag.name,
  duration: durationMinutes,
  timestamp: Date.now(),
  mode,
});

const getElapsedSeconds = (totalDuration: number, remainingSeconds: number) => {
  const elapsed = totalDuration - remainingSeconds;
  return Math.min(totalDuration, Math.max(0, elapsed));
};

type NextModeDecision = {
  nextMode: TimerMode;
  nextWorkSessionsSinceLongBreak: number;
  notificationTitle: string;
  notificationBody: string;
};

const getNextModeDecision = (currentMode: TimerMode, workSessionsSinceLongBreak: number): NextModeDecision => {
  if (currentMode === TimerMode.WORK) {
    if (workSessionsSinceLongBreak >= SHORT_BREAKS_BEFORE_LONG) {
      return {
        nextMode: TimerMode.LONG_BREAK,
        nextWorkSessionsSinceLongBreak: 0,
        notificationTitle: 'Work session finished!',
        notificationBody: 'Time for a well-deserved Long Break.',
      };
    }

    const nextCount = workSessionsSinceLongBreak + 1;
    return {
      nextMode: TimerMode.SHORT_BREAK,
      nextWorkSessionsSinceLongBreak: nextCount,
      notificationTitle: 'Work session finished!',
      notificationBody: `Take a short break. Break ${nextCount} of ${SHORT_BREAKS_BEFORE_LONG}.`,
    };
  }

  return {
    nextMode: TimerMode.WORK,
    nextWorkSessionsSinceLongBreak: workSessionsSinceLongBreak,
    notificationTitle: 'Break is over!',
    notificationBody: 'Time to get back to work. Stay focused!',
  };
};

const getIpcRenderer = () => {
  const electron = (window as Window & {
    require?: (module: string) => { ipcRenderer?: { send: (channel: string, payload: StatusBarPayload) => void } };
  }).require?.('electron');
  return electron?.ipcRenderer;
};

const PomodoroTimer = ({ settings, tags, onComplete }: PomodoroTimerProps) => {
  const [mode, setMode] = useState<TimerMode>(TimerMode.WORK);
  const [timeLeft, setTimeLeft] = useState(settings.workDuration * 60);
  const [isActive, setIsActive] = useState(false);
  const [selectedTag, setSelectedTag] = useState<Tag>(tags[0] ?? FALLBACK_TAG);
  const [workSessionsSinceLongBreak, setWorkSessionsSinceLongBreak] = useState(0);
  const timerRef = useRef<number | null>(null);
  const availableTags = useMemo(() => (tags.length > 0 ? tags : [FALLBACK_TAG]), [tags]);

  const durationByMode = useMemo(
    () => ({
      [TimerMode.WORK]: settings.workDuration * 60,
      [TimerMode.SHORT_BREAK]: settings.shortBreakDuration * 60,
      [TimerMode.LONG_BREAK]: settings.longBreakDuration * 60,
    }),
    [settings]
  );
  const sessionDurationRef = useRef(durationByMode[TimerMode.WORK]);
  const configRef = useRef({ mode: TimerMode.WORK, durationByMode });

  useEffect(() => {
    const match = availableTags.find((tag) => tag.id === selectedTag.id);
    if (!match) {
      setSelectedTag(availableTags[0]);
      return;
    }
    if (match !== selectedTag) {
      setSelectedTag(match);
    }
  }, [availableTags, selectedTag]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  const sendSystemNotification = useCallback((title: string, body: string) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    const icon = new URL('./icon.png', window.location.href).toString();
    new Notification(title, { body, icon });
  }, []);

  const stopTimer = useCallback(() => {
    setIsActive(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const setModeAndReset = useCallback(
    (newMode: TimerMode) => {
      const nextDuration = durationByMode[newMode];
      stopTimer();
      setMode(newMode);
      sessionDurationRef.current = nextDuration;
      setTimeLeft(nextDuration);
    },
    [durationByMode, stopTimer]
  );

  useEffect(() => {
    const configChanged =
      configRef.current.mode !== mode || configRef.current.durationByMode !== durationByMode;
    if (!isActive && configChanged) {
      const nextDuration = durationByMode[mode];
      sessionDurationRef.current = nextDuration;
      setTimeLeft(nextDuration);
    }
    configRef.current = { mode, durationByMode };
  }, [durationByMode, isActive, mode]);

  const recordElapsedSession = useCallback(
    (elapsedSeconds: number) => {
      if (elapsedSeconds <= 0) return false;
      const elapsedMinutes = Number((elapsedSeconds / 60).toFixed(2));
      if (elapsedMinutes <= 0) return false;
      onComplete(buildSession(mode, selectedTag, elapsedMinutes));
      return true;
    },
    [mode, onComplete, selectedTag]
  );

  const getElapsedSecondsForCurrentSession = useCallback(() => {
    return getElapsedSeconds(sessionDurationRef.current, timeLeft);
  }, [timeLeft]);

  const finalizeCurrentSession = useCallback(() => {
    const elapsedSeconds = getElapsedSecondsForCurrentSession();
    return recordElapsedSession(elapsedSeconds);
  }, [getElapsedSecondsForCurrentSession, recordElapsedSession]);

  const updateWorkSessionsForManualBreak = useCallback((nextMode: TimerMode) => {
    if (nextMode === TimerMode.WORK) return;
    setWorkSessionsSinceLongBreak((prev) => {
      if (nextMode === TimerMode.LONG_BREAK) return 0;
      if (nextMode === TimerMode.SHORT_BREAK) {
        return Math.min(prev + 1, SHORT_BREAKS_BEFORE_LONG);
      }
      return prev;
    });
  }, []);

  const handleTimerComplete = useCallback(() => {
    finalizeCurrentSession();

    const audio = new Audio(ALERT_SOUND_URL);
    audio.play().catch(() => {});

    const decision = getNextModeDecision(mode, workSessionsSinceLongBreak);
    setWorkSessionsSinceLongBreak(decision.nextWorkSessionsSinceLongBreak);
    sendSystemNotification(decision.notificationTitle, decision.notificationBody);
    setModeAndReset(decision.nextMode);
  }, [
    finalizeCurrentSession,
    mode,
    sendSystemNotification,
    setModeAndReset,
    workSessionsSinceLongBreak,
  ]);

  useEffect(() => {
    if (!isActive) return;
    timerRef.current = window.setInterval(() => {
      setTimeLeft(prev => Math.max(prev - 1, 0));
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isActive]);

  useEffect(() => {
    if (isActive && timeLeft <= 0) {
      handleTimerComplete();
    }
  }, [handleTimerComplete, isActive, timeLeft]);

  const toggleTimer = () => setIsActive(prev => !prev);

  const resetTimer = () => {
    stopTimer();
    const nextDuration = durationByMode[mode];
    sessionDurationRef.current = nextDuration;
    setTimeLeft(nextDuration);
  };

  const confirmAndPersistIfNeeded = (nextMode: TimerMode) => {
    const elapsedSeconds = getElapsedSecondsForCurrentSession();
    if (elapsedSeconds <= 0) return true;
    const shouldFinalize = window.confirm(END_SESSION_CONFIRM_MESSAGE);
    if (!shouldFinalize) return false;
    const didRecord = recordElapsedSession(elapsedSeconds);
    if (didRecord && mode === TimerMode.WORK) {
      updateWorkSessionsForManualBreak(nextMode);
    }
    return true;
  };

  const handleModeSelection = (nextMode: TimerMode) => {
    if (nextMode === mode) return;
    const shouldSwitch = confirmAndPersistIfNeeded(nextMode);
    if (!shouldSwitch) {
      return;
    }
    setModeAndReset(nextMode);
  };

  const sendStatusBarUpdate = useCallback((payload: StatusBarPayload) => {
    const ipcRenderer = getIpcRenderer();
    if (!ipcRenderer) return;
    ipcRenderer.send(STATUS_UPDATE_CHANNEL, payload);
  }, []);

  const formattedTime = formatTime(timeLeft);
  const totalDuration = sessionDurationRef.current;
  const progress = totalDuration === 0
    ? 0
    : Math.min(100, Math.max(0, ((totalDuration - timeLeft) / totalDuration) * 100));
  const progressOffset = CIRCLE_CIRCUMFERENCE - (progress * CIRCLE_CIRCUMFERENCE) / 100;

  useEffect(() => {
    sendStatusBarUpdate({ time: formattedTime, mode, isActive });
  }, [formattedTime, mode, isActive, sendStatusBarUpdate]);

  return (
    <div className="flex flex-col items-center">
      <div className="mb-6 flex gap-1.5">
        {CYCLE_STEPS.map((step) => (
          <div
            key={step}
            className={`w-8 h-1.5 rounded-full transition-colors ${
              step <= workSessionsSinceLongBreak ? 'bg-slate-900' : 'bg-slate-200'
            } ${step === WORK_SESSIONS_PER_LONG_BREAK ? 'w-12 border border-slate-300' : ''}`}
            title={step === WORK_SESSIONS_PER_LONG_BREAK ? 'Next: Long Break' : `Short Break ${step}`}
          />
        ))}
      </div>

      <div className="flex bg-slate-200 p-1 rounded-xl mb-12">
        {Object.values(TimerMode).map((value) => (
          <button
            key={value}
            onClick={() => handleModeSelection(value)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              mode === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {MODE_LABELS[value]}
          </button>
        ))}
      </div>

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
              mode === TimerMode.WORK ? 'stroke-slate-900' : 'stroke-emerald-500'
            }`}
            strokeWidth="8"
            strokeDasharray={`${CIRCLE_CIRCUMFERENCE}%`}
            strokeDashoffset={`${progressOffset}%`}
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
            mode === TimerMode.WORK ? 'bg-slate-900 hover:bg-slate-800' : 'bg-emerald-500 hover:bg-emerald-600'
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

      <div className="mt-16 w-full max-w-sm">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 block text-center">
          Current Activity Tag
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {availableTags.map((tag) => (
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
