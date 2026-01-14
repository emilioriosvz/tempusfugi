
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
        <button 
          onClick={() => {
            if(confirm("Clear all history?")) onClear();
          }}
          className="text-xs font-semibold text-rose-500 hover:text-rose-600 transition-colors"
        >
          Clear All
        </button>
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
