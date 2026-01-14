
export enum TimerMode {
  WORK = 'Work',
  SHORT_BREAK = 'Short Break',
  LONG_BREAK = 'Long Break'
}

export interface TimerSettings {
  workDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
}

export const DEFAULT_SETTINGS: TimerSettings = {
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15
};

export interface Session {
  id: string;
  tag: string;
  duration: number; // in minutes
  timestamp: number;
  mode: TimerMode;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export const DEFAULT_TAGS: Tag[] = [
  { id: '1', name: 'Work', color: 'bg-blue-500' },
  { id: '2', name: 'Study', color: 'bg-emerald-500' },
  { id: '3', name: 'Training', color: 'bg-amber-500' },
  { id: '4', name: 'Coding', color: 'bg-purple-500' },
  { id: '5', name: 'Other', color: 'bg-slate-500' },
];

export interface WeeklyStats {
  tag: string;
  count: number;
  totalMinutes: number;
}
