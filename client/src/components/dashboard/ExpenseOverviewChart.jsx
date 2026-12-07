import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatShortCurrency } from '../../utils/format';

const views = [
  { id: 'week', label: 'This week' },
  { id: 'months', label: 'Last 6 months' },
];

export default function ExpenseOverviewChart({ overview }) {
  const [view, setView] = useState('week');
  const rows = overview[view];

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Expense overview</h2>
        <div className="segmented" role="group" aria-label="Chart range">
          {views.map((item) => (
            <button
              key={item.id}
              type="button"
              className={view === item.id ? 'is-active' : ''}
              onClick={() => setView(item.id)}
              aria-pressed={view === item.id}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16a34a" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e8ec" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={52}
              tick={{ fill: '#64748b', fontSize: 12 }}
              tickFormatter={formatShortCurrency}
            />
            <Tooltip formatter={(value) => [formatCurrency(value), 'Spent']} />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="#16a34a"
              strokeWidth={2.5}
              fill="url(#expenseFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}