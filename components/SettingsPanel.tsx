import { TimerSettings } from '../types.js';

interface SettingsPanelProps {
  settings: TimerSettings;
  onSettingsChange: (settings: TimerSettings) => void;
}

const MIN_DURATION = 1;
const MAX_DURATION = 999;

const clampDuration = (value: number) => Math.min(MAX_DURATION, Math.max(MIN_DURATION, value));

const parseDuration = (value: string) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? MIN_DURATION : parsed;
};

const SettingsPanel = ({ settings, onSettingsChange }: SettingsPanelProps) => {
  const handleChange = (key: keyof TimerSettings, value: string) => {
    const nextValue = clampDuration(parseDuration(value));
    onSettingsChange({
      ...settings,
      [key]: nextValue,
    });
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
      <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6">
        Timer Settings (Minutes)
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">Work</label>
          <input
            type="number"
            value={settings.workDuration}
            onChange={(event) => handleChange('workDuration', event.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">Short Break</label>
          <input
            type="number"
            value={settings.shortBreakDuration}
            onChange={(event) => handleChange('shortBreakDuration', event.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">Long Break</label>
          <input
            type="number"
            value={settings.longBreakDuration}
            onChange={(event) => handleChange('longBreakDuration', event.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
          />
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
