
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
  duration: number;
  timestamp: number;
  mode: TimerMode;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export type TagColorOption = {
  label: string;
  value: string;
};

export const TAG_COLOR_OPTIONS: TagColorOption[] = [
  { label: 'Blue', value: 'bg-blue-500' },
  { label: 'Emerald', value: 'bg-emerald-500' },
  { label: 'Amber', value: 'bg-amber-500' },
  { label: 'Purple', value: 'bg-purple-500' },
  { label: 'Rose', value: 'bg-rose-500' },
  { label: 'Indigo', value: 'bg-indigo-500' },
  { label: 'Teal', value: 'bg-teal-500' },
  { label: 'Slate', value: 'bg-slate-500' },
];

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
