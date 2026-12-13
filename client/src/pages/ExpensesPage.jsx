import { useEffect, useState } from 'react';
import { Link, useLocation, useOutletContext, useSearchParams } from 'react-router-dom';
import { deleteExpense, fetchCategories, fetchExpenses } from '../services/expenseService';
import { formatCurrency, formatDate } from '../utils/format';

export default function ExpensesPage() {
  // searchTerm comes from the search box in the top bar.
  const { searchTerm } = useOutletContext();
  const location = useLocation();

  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [searchParams] = useSearchParams();
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(location.state?.flash || '');

  useEffect(() => {
    fetchCategories()
      .then((data) => setCategories(data.categories))
      .catch((err) => setError(err.message));
  }, []);

  // Reload the list whenever a filter or the search text changes.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    // The short delay avoids a request on every keystroke while typing.
    const timer = setTimeout(() => {
      fetchExpenses({ search: searchTerm, categoryId, from, to })
        .then((data) => {
          if (!cancelled) {
            setExpenses(data.expenses);
            setError('');
          }
        })
        .catch((err) => {
          if (!cancelled) setError(err.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
//
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchTerm, categoryId, from, to]);

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Delete "${item.description}" (${formatCurrency(item.amount)})? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      await deleteExpense(item.id);
      setExpenses((current) => current.filter((e) => e.id !== item.id));
      setFlash('Expense deleted.');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  function clearFilters() {
    setCategoryId('');
    setFrom('');
    setTo('');
  }

  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const hasFilters = Boolean(categoryId || from || to || searchTerm);

  return (
    <>
      <div className="page-head-row">
        <div className="page-title">
          <h1>Expenses</h1>
          <p>Every expense you have recorded.</p>
        </div>
        <Link to="/expenses/new" className="button-primary button-inline">
          Add expense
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

      <section className="panel">
        <div className="filters">
          <div className="form-field">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="filter-from">From</label>
            <input id="filter-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="filter-to">To</label>
            <input id="filter-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          {hasFilters && (
            <button type="button" className="button-secondary" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <p className="empty-state">Loading expenses...</p>
        ) : expenses.length === 0 ? (
          <p className="empty-state">
            No expenses found. {hasFilters ? 'Try changing your filters or search.' : 'Add your first expense to get started.'}
          </p>
        ) : (
          <>
            <p className="list-summary">
              {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} · Total{' '}
              <strong>{formatCurrency(total)}</strong>
            </p>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Expense</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th className="align-right">Amount</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Expense" className="cell-name">
                      {item.description}
                    </td>
                    <td data-label="Category">
                      <span
                        className="pill"
                        style={{ background: `${item.categoryColor}1f`, color: item.categoryColor }}
                      >
                        {item.categoryName}
                      </span>
                    </td>
                    <td data-label="Date">{formatDate(item.expenseDate)}</td>
                    <td data-label="Amount" className="align-right cell-amount">
                      -{formatCurrency(item.amount)}
                    </td>
                    <td data-label="Actions" className="align-right">
                      <div className="row-actions">
                        <Link to={`/expenses/${item.id}/edit`} className="button-small">
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="button-small button-danger"
                          onClick={() => handleDelete(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </>
  );
}