import { useState } from 'react';
import { Link } from 'react-router-dom';
import SummaryCard from '../components/dashboard/SummaryCard';
import ExpenseOverviewChart from '../components/dashboard/ExpenseOverviewChart';
import CategoryBreakdown from '../components/dashboard/CategoryBreakdown';
import RecentTransactions from '../components/dashboard/RecentTransactions';
import BudgetUsage from '../components/dashboard/BudgetUsage';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatPercent } from '../utils/format';
import '../styles/dashboard-extra.css';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
//
function budgetStatus(used, hasBudget) {
  if (!hasBudget) return 'You have not set a monthly budget yet.';
  if (used >= 100) return 'You have gone over your monthly budget.';
  if (used >= 80) return 'You are close to your monthly budget limit.';
  return 'You are on track this month.';
}

export default function DashboardPage({ data, loading, error, searchTerm, updatedAt, refresh }) {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  if (loading) {
    return <p className="page-message">Loading your dashboard...</p>;
  }
  if (error && !data) {
    return <p className="page-message is-error">{error}</p>;
  }

  const { summary, overview, categories, transactions, budgets = [] } = data;
  const hasBudget = summary.monthlyBudget > 0;
  const remaining = summary.monthlyBudget - summary.totalExpenses;
  const used = hasBudget ? (summary.totalExpenses / summary.monthlyBudget) * 100 : 0;
  const firstName = user?.fullName?.split(' ')[0] || '';

  return (
    <>
      <section className="dash-hero">
        <div>
          <h1>{firstName ? `${greeting()}, ${firstName}` : greeting()}</h1>
          <p>{budgetStatus(used, hasBudget)}</p>
          {updatedAt && (
            <span className="dash-hero-updated">
              Updated {updatedAt.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
              {' · '}refreshes every 30 seconds
            </span>
          )}
        </div>
        <div className="dash-hero-actions">
          <button
            type="button"
            className="hero-button is-ghost"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <Link to="/expenses/new" className="hero-button">
            Add expense
          </Link>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          Could not refresh the dashboard: {error}
        </div>
      )}

      <div className="summary-grid">
        <SummaryCard
          title="Spent this week"
          value={formatCurrency(summary.weekExpenses)}
          icon="wallet"
          tone="blue"
          note="Monday until today"
        />
        <SummaryCard
          title="Total expenses"
          value={formatCurrency(summary.totalExpenses)}
          icon="trendingDown"
          tone="red"
          note="Spent this month"
        />
        <SummaryCard
          title="Monthly budget"
          value={hasBudget ? formatCurrency(summary.monthlyBudget) : 'Not set'}
          icon="target"
          tone={used >= 100 ? 'red' : 'amber'}
          note={hasBudget ? `${formatPercent(used)} of your budget used` : 'Set one on the Budgets page'}
          progress={hasBudget ? used : undefined}
        />
        <SummaryCard
          title="Remaining budget"
          value={hasBudget ? formatCurrency(remaining) : '—'}
          icon="checkCircle"
          tone={hasBudget && remaining < 0 ? 'red' : 'green'}
          note={
            !hasBudget
              ? 'Needs a monthly budget'
              : remaining < 0
                ? 'Over budget this month'
                : 'Left to spend this month'
          }
        />
      </div>

      <div className="dashboard-grid">
        <ExpenseOverviewChart overview={overview} />
        <CategoryBreakdown categories={categories} />
      </div>

      <div className="dashboard-grid is-reverse">
        <BudgetUsage budgets={budgets} />
        <RecentTransactions
          transactions={transactions}
          categories={categories}
          searchTerm={searchTerm}
        />
      </div>
    </>
  );
}