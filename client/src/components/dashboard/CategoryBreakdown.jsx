import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { formatCurrency, formatPercent } from '../../utils/format';

export default function CategoryBreakdown({
  categories,
  emptyMessage = 'No expenses this month yet.',
}) {
  const total = categories.reduce((sum, category) => sum + category.amount, 0);

  if (categories.length === 0) {
    return (
      <section className="panel">
        <div className="panel-head">
          <h2>Category breakdown</h2>
        </div>
        <p className="empty-state">{emptyMessage}</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Category breakdown</h2>
      </div>

      <div className="donut-box">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={categories}
              dataKey="amount"
              nameKey="name"
              innerRadius={58}
              outerRadius={82}
              paddingAngle={2}
              stroke="none"
            >
              {categories.map((category) => (
                <Cell key={category.id} fill={category.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <span className="donut-center-label">Total spent</span>
          <span className="donut-center-value">{formatCurrency(total)}</span>
        </div>
      </div>

      <ul className="category-list">
        {categories.map((category) => {
          const share = total > 0 ? (category.amount / total) * 100 : 0;
          return (
            <li key={category.id}>
              <div className="category-row">
                <span className="dot" style={{ background: category.color }} />
                <span className="category-name">{category.name}</span>
                <span className="category-amount">{formatCurrency(category.amount)}</span>
                <span className="category-share">{formatPercent(share)}</span>
              </div>
              <div className="progress thin">
                <span
                  className="progress-fill"
                  style={{ width: `${share}%`, background: category.color }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}