import { useState } from "react";
import {
  DEFAULT_SETTINGS,
  DEFAULT_TAGS,
  Session,
  Tag,
  TAG_COLOR_OPTIONS,
  TimerSettings,
} from "./types.js";
import PomodoroTimer from "./components/PomodoroTimer.js";
import StatsDashboard from "./components/StatsDashboard.js";
import SessionHistory from "./components/SessionHistory.js";
import SettingsPanel from "./components/SettingsPanel.js";
import { usePersistentState } from "./hooks/usePersistentState.js";
import { createId } from "./utils/id.js";

const STORAGE_KEYS = {
  sessions: "pomo_sessions",
  settings: "pomo_settings",
  tags: "pomo_tags",
} as const;

const TABS = [
  { id: "timer", icon: "fa-stopwatch", label: "Timer" },
  { id: "stats", icon: "fa-chart-simple", label: "Stats" },
  { id: "history", icon: "fa-list-ul", label: "History" },
  { id: "settings", icon: "fa-gear", label: "Settings" },
] as const;

type AppTab = (typeof TABS)[number]["id"];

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
    if (!parsed || typeof parsed !== "object") return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(parsed as Partial<TimerSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

const parseTags = (raw: string) => {
  try {
    const allowedColors = new Set(
      TAG_COLOR_OPTIONS.map((option) => option.value)
    );
    const defaultColor = TAG_COLOR_OPTIONS[0]?.value ?? "bg-slate-500";
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_TAGS;
    const normalized = parsed
      .map((tag, index) => {
        const name = typeof tag?.name === "string" ? tag.name.trim() : "";
        const color =
          typeof tag?.color === "string" && allowedColors.has(tag.color)
            ? tag.color
            : defaultColor;
        if (!name || !color) return null;
        const id =
          typeof tag?.id === "string" && tag.id.trim()
            ? tag.id
            : `tag-${index}-${name}`;
        return { id, name, color } as Tag;
      })
      .filter((tag): tag is Tag => Boolean(tag));
    return normalized.length > 0 ? normalized : DEFAULT_TAGS;
  } catch {
    return DEFAULT_TAGS;
  }
};

const colorPalette = TAG_COLOR_OPTIONS.map((option) => option.value);

const ensureTagsForSessions = (existing: Tag[], sessions: Session[]) => {
  const knownNames = new Set(existing.map((tag) => tag.name));
  const nextTags = [...existing];
  let colorIndex = existing.length;

  for (const session of sessions) {
    if (knownNames.has(session.tag)) continue;
    const color =
      colorPalette[colorIndex % colorPalette.length] ?? "bg-slate-500";
    nextTags.push({ id: createId(), name: session.tag, color });
    knownNames.add(session.tag);
    colorIndex += 1;
  }

  return nextTags;
};

const getTagRenameMap = (previous: Tag[], next: Tag[]) => {
  const renameMap = new Map<string, string>();
  for (const nextTag of next) {
    const previousTag = previous.find((tag) => tag.id === nextTag.id);
    if (previousTag && previousTag.name !== nextTag.name) {
      renameMap.set(previousTag.name, nextTag.name);
    }
  }
  return renameMap;
};

const applyTagRenames = (
  sessions: Session[],
  renameMap: Map<string, string>
) => {
  if (renameMap.size === 0) return sessions;
  return sessions.map((session) => {
    const nextName = renameMap.get(session.tag);
    return nextName ? { ...session, tag: nextName } : session;
  });
};

const App = () => {
  const [sessions, setSessions] = usePersistentState<Session[]>(
    STORAGE_KEYS.sessions,
    [],
    {
      deserialize: parseSessions,
    }
  );
  const [settings, setSettings] = usePersistentState<TimerSettings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS,
    {
      deserialize: parseSettings,
    }
  );
  const [tags, setTags] = usePersistentState<Tag[]>(
    STORAGE_KEYS.tags,
    DEFAULT_TAGS,
    {
      deserialize: parseTags,
    }
  );
  const [activeTab, setActiveTab] = useState<AppTab>("timer");

  const handleSessionComplete = (session: Session) => {
    setSessions((prev) => [session, ...prev]);
  };

  const handleClearSessions = () => {
    setSessions([]);
  };

  const handleImportSessions = (imported: Session[]) => {
    const normalized = imported.filter((session) => {
      return Boolean(
        session &&
          typeof session.id === "string" &&
          session.id.length > 0 &&
          typeof session.tag === "string" &&
          session.tag.length > 0 &&
          Number.isFinite(session.duration) &&
          session.duration > 0 &&
          Number.isFinite(session.timestamp) &&
          session.timestamp > 0
      );
    });
    const sorted = [...normalized].sort((a, b) => b.timestamp - a.timestamp);
    setSessions(sorted);
    setTags((currentTags) => ensureTagsForSessions(currentTags, sorted));
  };

  const handleTagsChange = (nextTags: Tag[]) => {
    const renameMap = getTagRenameMap(tags, nextTags);
    if (renameMap.size > 0) {
      setSessions((currentSessions) =>
        applyTagRenames(currentSessions, renameMap)
      );
    }
    setTags(nextTags);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="./icon.png"
              alt="Tempus Fugi"
              className="w-8 h-8 rounded-lg"
            />
            <h1 className="text-xl font-bold text-slate-800 tracking-tight hidden sm:block">
              Tempus Fugi
            </h1>
          </div>
          <nav className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === tab.id
                    ? "bg-white shadow-sm text-slate-900"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <i className={`fas ${tab.icon}`}></i>
                <span className="hidden xs:inline capitalize">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-8">
        <div
          className={
            activeTab === "timer" ? "animate-in fade-in duration-500" : "hidden"
          }
          aria-hidden={activeTab !== "timer"}
        >
          <PomodoroTimer
            settings={settings}
            tags={tags}
            onComplete={handleSessionComplete}
          />
        </div>

        {activeTab === "stats" && (
          <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <StatsDashboard sessions={sessions} tags={tags} />
          </div>
        )}

        {activeTab === "history" && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <SessionHistory
              sessions={sessions}
              tags={tags}
              onClear={handleClearSessions}
              onImport={handleImportSessions}
            />
          </div>
        )}

        {activeTab === "settings" && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <SettingsPanel
              settings={settings}
              onSettingsChange={setSettings}
              tags={tags}
              onTagsChange={handleTagsChange}
            />
          </div>
        )}
      </main>

      <footer className="py-8 text-center text-slate-400 text-sm border-t border-slate-100 mt-auto">
        <p>
          © {new Date().getFullYear()} Tempus Fugi. Work smart, try to do it
          only once ☠️.
        </p>
      </footer>
    </div>
  );
};

export default App;
