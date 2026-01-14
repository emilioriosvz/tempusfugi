import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DEFAULT_TAGS, Session, WeeklyStats } from '../types.js';

interface StatsDashboardProps {
  sessions: Session[];
}

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#64748b'];

const buildStatsByTag = (sessions: Session[]): WeeklyStats[] => {
  const totals = new Map<string, WeeklyStats>();

  for (const tag of DEFAULT_TAGS) {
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

const StatsDashboard = ({ sessions }: StatsDashboardProps) => {
  const stats = buildStatsByTag(sessions);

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

export default StatsDashboard;
