
import React from 'react';
import { Session, DEFAULT_TAGS } from '../types.js';

interface SessionHistoryProps {
  sessions: Session[];
  onClear: () => void;
}

const SessionHistory = ({ sessions, onClear }: SessionHistoryProps) => {
  const getTagColor = (tagName: string) => {
    return DEFAULT_TAGS.find(t => t.name === tagName)?.color || 'bg-slate-500';
  };

  const escapeCsvValue = (value: string | number) => {
    const stringValue = String(value);
    if (stringValue.includes('"') || stringValue.includes(',') || stringValue.includes('\n')) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  };

  const exportSessionsCsv = () => {
    if (sessions.length === 0) return;

    const header = [
      'id',
      'tag',
      'duration_minutes',
      'timestamp_ms',
      'date_iso',
      'mode'
    ];

    const rows = sessions.map(session => [
      session.id,
      session.tag,
      session.duration,
      session.timestamp,
      new Date(session.timestamp).toISOString(),
      session.mode
    ]);

    const csvContent = [
      header.map(escapeCsvValue).join(','),
      ...rows.map(row => row.map(escapeCsvValue).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    link.href = url;
    link.download = `pomotag-sessions-${timestamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (sessions.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 shadow-sm border border-slate-100 text-center">
        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
          <i className="fas fa-history text-3xl"></i>
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">History is empty</h3>
        <p className="text-slate-500">Your completed focus sessions will appear here.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-bold text-slate-800">Session History</h3>
        <div className="flex items-center gap-3">
          <button
            onClick={exportSessionsCsv}
            className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors"
          >
            Export CSV
          </button>
          <button
            onClick={() => {
              if(confirm("Clear all history?")) onClear();
            }}
            className="text-xs font-semibold text-rose-500 hover:text-rose-600 transition-colors"
          >
            Clear All
          </button>
        </div>
      </div>
      <div className="divide-y divide-slate-50">
        {sessions.map(session => (
          <div key={session.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-2 h-10 rounded-full ${getTagColor(session.tag)}`}></div>
              <div>
                <p className="font-semibold text-slate-800 capitalize">{session.tag}</p>
                <p className="text-xs text-slate-400">
                  {new Date(session.timestamp).toLocaleDateString()} at {new Date(session.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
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
