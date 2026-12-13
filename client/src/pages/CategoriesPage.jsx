import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCategorySummary } from '../services/categoryService';
import { formatCurrency, formatPercent } from '../utils/format';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
//
  useEffect(() => {
    let cancelled = false;

    fetchCategorySummary()
      .then((data) => {
        if (!cancelled) setCategories(data.categories);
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

  if (loading) {
    return <p className="page-message">Loading categories...</p>;
  }
  if (error) {
    return <p className="page-message is-error">{error}</p>;
  }

  const monthName = new Date().toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
  const monthTotal = categories.reduce((sum, c) => sum + c.monthTotal, 0);

  // Highest spending first; categories with no spending go last, in name order.
  const sorted = [...categories].sort(
    (a, b) => b.monthTotal - a.monthTotal || a.name.localeCompare(b.name)
  );

  return (
    <>
      <div className="page-title">
        <h1>Categories</h1>
        <p>
          {monthTotal > 0
            ? `You spent ${formatCurrency(monthTotal)} in ${monthName}.`
            : `No expenses recorded in ${monthName} yet.`}
        </p>
      </div>

      <div className="category-grid">
        {sorted.map((category) => {
          const share = monthTotal > 0 ? (category.monthTotal / monthTotal) * 100 : 0;
          return (
            <article
              key={category.id}
              className={`category-card ${category.monthCount === 0 ? 'is-empty' : ''}`}
            >
              <div className="category-card-head">
                <span className="category-swatch" style={{ background: category.color }} />
                <h2>{category.name}</h2>
              </div>

              <p className="category-card-amount">{formatCurrency(category.monthTotal)}</p>

              <div className="progress thin">
                <span
                  className="progress-fill"
                  style={{ width: `${share}%`, background: category.color }}
                />
              </div>

              <div className="category-card-meta">
                <span>
                  {category.monthCount === 0
                    ? 'No expenses this month'
                    : `${category.monthCount} ${category.monthCount === 1 ? 'expense' : 'expenses'} · ${formatPercent(share)}`}
                </span>
              </div>
              <div className="category-card-meta">
                <span>All time: {formatCurrency(category.allTimeTotal)}</span>
              </div>

              <Link to={`/expenses?categoryId=${category.id}`} className="category-card-link">
                View expenses
              </Link>
            </article>
          );
        })}
      </div>
    </>
  );
}