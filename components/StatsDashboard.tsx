import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Session, Tag, WeeklyStats } from '../types.js';

interface StatsDashboardProps {
  sessions: Session[];
  tags: Tag[];
}

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#64748b'];

const buildStatsByTag = (sessions: Session[], tags: Tag[]): WeeklyStats[] => {
  const totals = new Map<string, WeeklyStats>();

  for (const tag of tags) {
    totals.set(tag.name, { tag: tag.name, count: 0, totalMinutes: 0 });
  }

  for (const session of sessions) {
    const current = totals.get(session.tag);
    if (current) {
      current.count += 1;
      current.totalMinutes += session.duration;
      continue;
    }

    totals.set(session.tag, { tag: session.tag, count: 1, totalMinutes: session.duration });
  }

  return Array.from(totals.values()).filter(({ count }) => count > 0);
};

const parseDateInput = (value: string) => {
  const [year, month, day] = value.split('-').map((part) => Number.parseInt(part, 10));
  if (!year || !month || !day) return null;
  return { year, month, day };
};

const getRangeStart = (value: string) => {
  const parsed = parseDateInput(value);
  if (!parsed) return null;
  return new Date(parsed.year, parsed.month - 1, parsed.day, 0, 0, 0, 0).getTime();
};

const getRangeEnd = (value: string) => {
  const parsed = parseDateInput(value);
  if (!parsed) return null;
  return new Date(parsed.year, parsed.month - 1, parsed.day, 23, 59, 59, 999).getTime();
};

const StatsDashboard = ({ sessions, tags }: StatsDashboardProps) => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { filteredSessions, hasInvalidRange } = useMemo(() => {
    const start = startDate ? getRangeStart(startDate) : null;
    const end = endDate ? getRangeEnd(endDate) : null;
    if (start !== null && end !== null && start > end) {
      return { filteredSessions: [], hasInvalidRange: true };
    }
    const filtered = sessions.filter((session) => {
      if (start !== null && session.timestamp < start) return false;
      if (end !== null && session.timestamp > end) return false;
      return true;
    });
    return { filteredSessions: filtered, hasInvalidRange: false };
  }, [endDate, sessions, startDate]);

  const stats = useMemo(() => buildStatsByTag(filteredSessions, tags), [filteredSessions, tags]);

  if (sessions.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 shadow-sm border border-slate-100 text-center">
        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
          <i className="fas fa-chart-pie text-3xl"></i>
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">No stats yet</h3>
        <p className="text-slate-500">Complete your first Pomodoro to see the analytics.</p>
      </div>
    );
  }

  const content = () => {
    if (hasInvalidRange) {
      return (
        <div className="bg-white rounded-2xl p-12 shadow-sm border border-slate-100 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
            <i className="fas fa-calendar-xmark text-3xl"></i>
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">Invalid date range</h3>
          <p className="text-slate-500">Choose a start date before the end date.</p>
        </div>
      );
    }

    if (filteredSessions.length === 0) {
      return (
        <div className="bg-white rounded-2xl p-12 shadow-sm border border-slate-100 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
            <i className="fas fa-calendar text-3xl"></i>
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">No data for selected range</h3>
          <p className="text-slate-500">Try adjusting the dates to see results.</p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6">Total Minutes Focus</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="tag" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="totalMinutes" radius={[4, 4, 0, 0]}>
                  {stats.map((entry, index) => (
                    <Cell key={entry.tag} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6">Session Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats}
                  dataKey="count"
                  nameKey="tag"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                >
                  {stats.map((entry, index) => (
                    <Cell key={entry.tag} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">From</label>
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">To</label>
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>
          <button
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors"
          >
            Clear dates
          </button>
        </div>
      </div>

      {content()}
    </div>
  );
};

export default StatsDashboard;
