import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import SummaryCard from '../components/dashboard/SummaryCard';
import CategoryBreakdown from '../components/dashboard/CategoryBreakdown';
import { fetchReport } from '../services/reportService';
import { defaultRange, longLabel, shortLabel } from '../utils/reportLabels';
import { formatCurrency, formatDate, formatShortCurrency } from '../utils/format';

const GROUPS = [
  { id: 'day', label: 'Daily' },
  { id: 'week', label: 'Weekly' },
  { id: 'month', label: 'Monthly' },
];

export default function ReportsPage() {
  const [group, setGroup] = useState('day');
  const [range, setRange] = useState(() => defaultRange('day'));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load the report whenever the view or the dates change.
  useEffect(() => {
    if (!range.from || !range.to) {
      setError('Choose both a start date and an end date.');
      setLoading(false);
      return undefined;
    }
    if (range.from > range.to) {
      setError('The start date must be on or before the end date.');
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    fetchReport({ from: range.from, to: range.to, group })
      .then((data) => {
        if (!cancelled) setReport(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [group, range.from, range.to]);

  function changeGroup(nextGroup) {
    setGroup(nextGroup);
    setRange(defaultRange(nextGroup)); // each view starts with a sensible range
  }

  // Use the group the data was built for, so labels never mismatch while loading.
  const shown = report?.range.group;
  const groupLabel = GROUPS.find((g) => g.id === shown)?.label;

  return (
    <>
      <div className="page-title">
        <h1>Reports</h1>
        <p>See where your money went over time.</p>
      </div>

      <div className="report-toolbar">
        <div className="toolbar-group">
          <span className="toolbar-label">View</span>
          <div className="segmented" role="group" aria-label="Report view">
            {GROUPS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={group === item.id ? 'is-active' : ''}
                onClick={() => changeGroup(item.id)}
                aria-pressed={group === item.id}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="report-from">From</label>
          <input
            id="report-from"
            type="date"
            value={range.from}
            onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
          />
        </div>
        <div className="form-field">
          <label htmlFor="report-to">To</label>
          <input
            id="report-to"
            type="date"
            value={range.to}
            onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
          />
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {!report && loading && !error && <p className="page-message">Loading report...</p>}

      {report && !error && (
        <div className={loading ? 'is-loading' : ''}>
          <div className="summary-grid">
            <SummaryCard
              title="Total spent"
              value={formatCurrency(report.summary.total)}
              icon="trendingDown"
              tone="red"
              note={`${formatDate(report.range.from)} to ${formatDate(report.range.to)}`}
            />
            <SummaryCard
              title="Expenses"
              value={String(report.summary.count)}
              icon="wallet"
              tone="blue"
              note={`In ${report.range.days} ${report.range.days === 1 ? 'day' : 'days'}`}
            />
            <SummaryCard
              title="Average per day"
              value={formatCurrency(report.summary.averagePerDay)}
              icon="target"
              tone="amber"
              note="Total divided by days in range"
            />
            <SummaryCard
              title="Top category"
              value={report.summary.topCategory ? report.summary.topCategory.name : '—'}
              icon="checkCircle"
              tone="green"
              note={
                report.summary.topCategory
                  ? formatCurrency(report.summary.topCategory.amount)
                  : 'No expenses in this range'
              }
            />
          </div>

          <div className="dashboard-grid">
            <section className="panel">
              <div className="panel-head">
                <h2>{groupLabel} spending</h2>
              </div>

              {report.summary.count === 0 ? (
                <p className="empty-state">No expenses in this range.</p>
              ) : (
                <>
                  <div className="chart-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={report.series}
                        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e8ec" />
                        <XAxis
                          dataKey="key"
                          tickFormatter={(key) => shortLabel(key, shown)}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={16}
                          tick={{ fill: '#64748b', fontSize: 12 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          width={52}
                          tick={{ fill: '#64748b', fontSize: 12 }}
                          tickFormatter={formatShortCurrency}
                        />
                        <Tooltip
                          labelFormatter={(key) => longLabel(key, shown)}
                          formatter={(value) => [formatCurrency(value), 'Spent']}
                          cursor={{ fill: '#f1f5f9' }}
                        />
                        <Bar dataKey="total" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  {shown !== 'day' && (
                    <p className="chart-note">
                      The first and last periods can be partial, because they are cut off by your dates.
                    </p>
                  )}
                </>
              )}
            </section>

            <CategoryBreakdown
              categories={report.categories}
              emptyMessage="No expenses in this range."
            />
          </div>

          <section className="panel">
            <div className="panel-head">
              <h2>Spending history</h2>
            </div>

            {report.summary.count === 0 ? (
              <p className="empty-state">No expenses in this range.</p>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th className="align-right">Expenses</th>
                      <th className="align-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...report.series].reverse().map((item) => (
                      <tr key={item.key} className={item.count === 0 ? 'row-muted' : ''}>
                        <td data-label="Period" className="cell-name">
                          {longLabel(item.key, shown)}
                        </td>
                        <td data-label="Expenses" className="align-right">
                          {item.count}
                        </td>
                        <td data-label="Total" className="align-right cell-amount">
                          {formatCurrency(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}