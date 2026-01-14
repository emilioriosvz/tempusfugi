import React from "react";
import { TimerSettings } from "../types.js";

interface SettingsPanelProps {
  settings: TimerSettings;
  onSettingsChange: (settings: TimerSettings) => void;
}

const SettingsPanel = ({ settings, onSettingsChange }: SettingsPanelProps) => {
  const handleChange = (key: keyof TimerSettings, value: string) => {
    const numValue = parseInt(value) || 1;
    // Basic bounds check to prevent extreme values
    onSettingsChange({
      ...settings,
      [key]: Math.max(1, Math.min(999, numValue)),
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
            onChange={(e) => handleChange("workDuration", e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">
            Short Break
          </label>
          <input
            type="number"
            value={settings.shortBreakDuration}
            onChange={(e) => handleChange("shortBreakDuration", e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-700">
            Long Break
          </label>
          <input
            type="number"
            value={settings.longBreakDuration}
            onChange={(e) => handleChange("longBreakDuration", e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
          />
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
