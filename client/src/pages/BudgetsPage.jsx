import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { deleteBudget, fetchBudgets } from '../services/budgetService';
import { formatCurrency, formatDate, formatPercent } from '../utils/format';

const STATUS_LABEL = { warning: 'Near limit', exceeded: 'Over budget' };

function fillClass(status) {
  if (status === 'exceeded') return 'tone-red';
  if (status === 'warning') return 'tone-amber';
  return '';
}
//
export default function BudgetsPage() {
  const location = useLocation();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(location.state?.flash || '');

  useEffect(() => {
    let cancelled = false;

    fetchBudgets()
      .then((data) => {
        if (!cancelled) setBudgets(data.budgets);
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
  }, []);

  async function handleDelete(budget) {
    const name = budget.categoryName || 'all spending';
    if (!window.confirm(`Delete the ${budget.period} budget for ${name}? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteBudget(budget.id);
      setBudgets((current) => current.filter((b) => b.id !== budget.id));
      setFlash('Budget deleted.');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <p className="page-message">Loading budgets...</p>;
  }

  const exceeded = budgets.filter((b) => b.status === 'exceeded').length;
  const warning = budgets.filter((b) => b.status === 'warning').length;

  return (
    <>
      <div className="page-head-row">
        <div className="page-title">
          <h1>Budgets</h1>
          <p>Set limits and see how much you have used.</p>
        </div>
        <Link to="/budgets/new" className="button-primary button-inline">
          Add budget
        </Link>
      </div>

      {flash && (
        <div className="alert alert-success" role="status">
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash('')} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {exceeded > 0 && (
        <div className="alert alert-error" role="alert">
          {exceeded} {exceeded === 1 ? 'budget is' : 'budgets are'} over the limit.
        </div>
      )}
      {exceeded === 0 && warning > 0 && (
        <div className="alert alert-warning" role="alert">
          {warning} {warning === 1 ? 'budget is' : 'budgets are'} close to the limit.
        </div>
      )}

      {budgets.length === 0 ? (
        <section className="panel">
          <p className="empty-state">
            You have no budgets yet. Set one to get a warning before you overspend.
          </p>
        </section>
      ) : (
        <div className="budget-grid">
          {budgets.map((budget) => (
            <article key={budget.id} className={`budget-card status-${budget.status}`}>
              <div className="budget-card-head">
                <div>
                  <h2>{budget.categoryName || 'All spending'}</h2>
                  <span className="tag">{budget.period === 'weekly' ? 'Weekly' : 'Monthly'}</span>
                </div>
                {STATUS_LABEL[budget.status] && (
                  <span className={`status-badge is-${budget.status}`}>
                    {STATUS_LABEL[budget.status]}
                  </span>
                )}
              </div>

              <p className="budget-card-amount">
                {formatCurrency(budget.spent)} <span>of {formatCurrency(budget.amountLimit)}</span>
              </p>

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

              <p className="budget-card-note">
                {budget.remaining < 0
                  ? `Over by ${formatCurrency(Math.abs(budget.remaining))}`
                  : `${formatCurrency(budget.remaining)} left`}{' '}
                · {formatPercent(budget.percent)} used
              </p>
              <p className="budget-card-meta">
                {formatDate(budget.periodStart)} to {formatDate(budget.periodEnd)} · warns at{' '}
                {budget.alertThreshold}%
              </p>

              <div className="row-actions budget-card-actions">
                <Link to={`/budgets/${budget.id}/edit`} className="button-small">
                  Edit
                </Link>
                <button
                  type="button"
                  className="button-small button-danger"
                  onClick={() => handleDelete(budget)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}