import { TAG_COLOR_OPTIONS, Tag, TimerSettings } from '../types.js';
import { createId } from '../utils/id.js';

interface SettingsPanelProps {
  settings: TimerSettings;
  onSettingsChange: (settings: TimerSettings) => void;
  tags: Tag[];
  onTagsChange: (tags: Tag[]) => void;
}

const MIN_DURATION = 1;
const MAX_DURATION = 999;
const DEFAULT_TAG_NAME = 'New Tag';

const clampDuration = (value: number) => Math.min(MAX_DURATION, Math.max(MIN_DURATION, value));

const parseDuration = (value: string) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? MIN_DURATION : parsed;
};

const normalizeTagName = (value: string) => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_TAG_NAME;
};

const SettingsPanel = ({ settings, onSettingsChange, tags, onTagsChange }: SettingsPanelProps) => {
  const handleChange = (key: keyof TimerSettings, value: string) => {
    const nextValue = clampDuration(parseDuration(value));
    onSettingsChange({
      ...settings,
      [key]: nextValue,
    });
  };

  const updateTag = (id: string, updater: (tag: Tag) => Tag) => {
    onTagsChange(tags.map((tag) => (tag.id === id ? updater(tag) : tag)));
  };

  const handleTagNameChange = (id: string, value: string) => {
    updateTag(id, (tag) => ({ ...tag, name: value }));
  };

  const handleTagNameBlur = (id: string) => {
    updateTag(id, (tag) => ({ ...tag, name: normalizeTagName(tag.name) }));
  };

  const handleTagColorChange = (id: string, value: string) => {
    updateTag(id, (tag) => ({ ...tag, color: value }));
  };

  const handleAddTag = () => {
    const defaultColor = TAG_COLOR_OPTIONS[0]?.value ?? 'bg-slate-500';
    onTagsChange([...tags, { id: createId(), name: DEFAULT_TAG_NAME, color: defaultColor }]);
  };

  const handleRemoveTag = (id: string) => {
    if (tags.length <= 1) return;
    onTagsChange(tags.filter((tag) => tag.id !== id));
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 space-y-10">
      <div>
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
              className="w-full px-3 py-2 border border-slate-200 rounded-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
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

      <div>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Activity Tags</h3>
          <button
            onClick={handleAddTag}
            className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors"
          >
            Add Tag
          </button>
        </div>

        <div className="space-y-3">
          {tags.map((tag) => (
            <div key={tag.id} className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${tag.color}`}></div>
              <input
                type="text"
                value={tag.name}
                onChange={(event) => handleTagNameChange(tag.id, event.target.value)}
                onBlur={() => handleTagNameBlur(tag.id)}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
              <select
                value={tag.color}
                onChange={(event) => handleTagColorChange(tag.id, event.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              >
                {TAG_COLOR_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                onClick={() => handleRemoveTag(tag.id)}
                disabled={tags.length <= 1}
                className={`text-xs font-semibold transition-colors ${
                  tags.length <= 1
                    ? 'text-slate-300 cursor-not-allowed'
                    : 'text-slate-900 hover:text-slate-700'
                }`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
