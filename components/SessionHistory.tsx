import { useMemo, useRef } from 'react';
import { Session, Tag, TimerMode } from '../types.js';
import { createId } from '../utils/id.js';

interface SessionHistoryProps {
  sessions: Session[];
  tags: Tag[];
  onClear: () => void;
  onImport: (sessions: Session[]) => void;
}

const FALLBACK_TAG_COLOR = 'bg-slate-500';
const CSV_COLUMNS = ['id', 'tag', 'duration_minutes', 'timestamp_ms', 'date_iso', 'mode'];

const formatSessionTimestamp = (timestamp: number) => {
  const date = new Date(timestamp);
  return `${date.toLocaleDateString()} at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

const escapeCsvValue = (value: string | number) => {
  const stringValue = String(value);
  if (stringValue.includes('"') || stringValue.includes(',') || stringValue.includes('\n')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

const buildCsvContent = (sessions: Session[]) => {
  const rows = sessions.map((session) => [
    session.id,
    session.tag,
    session.duration,
    session.timestamp,
    new Date(session.timestamp).toISOString(),
    session.mode,
  ]);

  return [
    CSV_COLUMNS.map(escapeCsvValue).join(','),
    ...rows.map((row) => row.map(escapeCsvValue).join(',')),
  ].join('\n');
};

const buildCsvFilename = () => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `tempus-fugi-sessions-${timestamp}.csv`;
};

const downloadCsv = (content: string, filename: string) => {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const parseCsvRows = (content: string) => {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i];

    if (inQuotes) {
      if (char === '"') {
        if (content[i + 1] === '"') {
          value += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        value += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      continue;
    }

    if (char === ',') {
      row.push(value);
      value = '';
      continue;
    }

    if (char === '\n') {
      row.push(value);
      rows.push(row);
      row = [];
      value = '';
      continue;
    }

    if (char !== '\r') {
      value += char;
    }
  }

  row.push(value);
  rows.push(row);

  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''));
};

const normalizeHeader = (value: string) => value.trim().toLowerCase();

const parseDuration = (value: string) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const parseTimestamp = (msValue: string, isoValue: string) => {
  const ms = Number.parseInt(msValue, 10);
  if (Number.isFinite(ms) && ms > 0) return ms;
  const parsedIso = Date.parse(isoValue);
  return Number.isFinite(parsedIso) ? parsedIso : null;
};

const parseMode = (value: string) => {
  const modes = Object.values(TimerMode);
  return modes.includes(value as TimerMode) ? (value as TimerMode) : TimerMode.WORK;
};

const parseSessionsFromCsv = (content: string) => {
  const rows = parseCsvRows(content);
  if (rows.length === 0) return [];

  const headerRow = rows[0].map(normalizeHeader);
  const headerIndex = new Map(headerRow.map((header, index) => [header, index]));
  const hasHeader = CSV_COLUMNS.every((column) => headerIndex.has(column));
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const getCell = (row: string[], column: string, fallbackIndex: number) => {
    if (hasHeader) {
      const index = headerIndex.get(column);
      return index === undefined ? '' : row[index] ?? '';
    }
    return row[fallbackIndex] ?? '';
  };

  return dataRows
    .map((row) => {
      const tag = getCell(row, 'tag', 1).trim();
      const duration = parseDuration(getCell(row, 'duration_minutes', 2));
      const timestamp = parseTimestamp(getCell(row, 'timestamp_ms', 3), getCell(row, 'date_iso', 4));
      if (!tag || duration === null || timestamp === null) return null;
      const id = getCell(row, 'id', 0).trim() || createId();
      const mode = parseMode(getCell(row, 'mode', 5).trim());
      return { id, tag, duration, timestamp, mode } as Session;
    })
    .filter((session): session is Session => Boolean(session));
};

const SessionHistory = ({ sessions, tags, onClear, onImport }: SessionHistoryProps) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tagColorByName = useMemo(() => new Map(tags.map((tag) => [tag.name, tag.color])), [tags]);
  const getTagColor = (tagName: string) => tagColorByName.get(tagName) ?? FALLBACK_TAG_COLOR;

  const handleExportCsv = () => {
    if (sessions.length === 0) return;
    downloadCsv(buildCsvContent(sessions), buildCsvFilename());
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (event: { target: HTMLInputElement }) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const imported = parseSessionsFromCsv(content);
      if (imported.length === 0) {
        window.alert('No sessions found in the selected CSV.');
        return;
      }
      const shouldReplace = sessions.length === 0 || window.confirm('Replace current history with imported sessions?');
      if (!shouldReplace) return;
      onImport(imported);
    };
    reader.onerror = () => {
      window.alert('Could not read the selected file.');
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleClear = () => {
    if (window.confirm('Clear all history?')) {
      onClear();
    }
  };

  if (sessions.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 shadow-sm border border-slate-100 text-center">
        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
          <i className="fas fa-history text-3xl"></i>
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">History is empty</h3>
        <p className="text-slate-500 mb-6">Your completed focus sessions will appear here.</p>
        <button
          onClick={handleImportClick}
          className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors"
        >
          Import CSV
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleImportFile}
        />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-bold text-slate-800">Session History</h3>
        <div className="flex items-center gap-3">
          <button
            onClick={handleImportClick}
            className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors"
          >
            Import CSV
          </button>
          <button
            onClick={handleExportCsv}
            className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors"
          >
            Export CSV
          </button>
          <button
            onClick={handleClear}
            className="text-xs font-semibold text-slate-900 hover:text-slate-700 transition-colors"
          >
            Clear All
          </button>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={handleImportFile}
      />
      <div className="divide-y divide-slate-50">
        {sessions.map((session) => (
          <div key={session.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-2 h-10 rounded-full ${getTagColor(session.tag)}`}></div>
              <div>
                <p className="font-semibold text-slate-800 capitalize">{session.tag}</p>
                <p className="text-xs text-slate-400">{formatSessionTimestamp(session.timestamp)}</p>
              </div>
            </div>
            <div className="text-right">
              <span className="block font-bold text-slate-800">{session.duration}m</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{session.mode}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SessionHistory;
