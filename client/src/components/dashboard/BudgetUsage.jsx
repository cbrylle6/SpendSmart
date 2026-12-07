import { Link } from 'react-router-dom';
import { formatCurrency, formatPercent } from '../../utils/format';

function fillClass(status) {
  if (status === 'exceeded') return 'tone-red';
  if (status === 'warning') return 'tone-amber';
  return '';
}

function noteFor(budget) {
  if (budget.status === 'exceeded') {
    return `Over by ${formatCurrency(Math.abs(budget.remaining))}`;
  }
  return `${formatCurrency(budget.remaining)} left · ${formatPercent(budget.percent)} used`;
}

export default function BudgetUsage({ budgets }) {
  // Show the budgets closest to their limit first (at most four).
  const shown = [...budgets].sort((a, b) => b.percent - a.percent).slice(0, 4);

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Budget usage</h2>
        {budgets.length > 0 && (
          <Link to="/budgets" className="link-button">
            Manage
          </Link>
        )}
      </div>

      {budgets.length === 0 ? (
        <p className="empty-state">
          No budgets yet.
          <br />
          <Link to="/budgets/new" className="link-button">
            Set a budget
          </Link>
        </p>
      ) : (
        <ul className="budget-list">
          {shown.map((budget) => (
            <li key={budget.id}>
              <div className="budget-list-head">
                <span className="budget-list-name">
                  {budget.categoryName || 'All spending'}{' '}
                  <span className="tag">{budget.period === 'weekly' ? 'Weekly' : 'Monthly'}</span>
                </span>
                <span className="budget-list-meta">
                  {formatCurrency(budget.spent)} of {formatCurrency(budget.amountLimit)}
                </span>
              </div>
              <div
                className="progress"
                role="progressbar"
                aria-valuenow={Math.round(budget.percent)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span
                  className={`progress-fill ${fillClass(budget.status)}`}
                  style={{ width: `${Math.min(budget.percent, 100)}%` }}
                />
              </div>
              <p className={`budget-list-note is-${budget.status}`}>{noteFor(budget)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}