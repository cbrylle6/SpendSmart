import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FormField from '../components/auth/FormField';
import { createBudget, fetchBudget, updateBudget } from '../services/budgetService';
import { fetchCategories } from '../services/expenseService';
//
function validate({ amountLimit, alertThreshold }) {
  const errors = {};

  const limit = Number(amountLimit);
  if (!amountLimit || Number.isNaN(limit) || limit <= 0) {
    errors.amountLimit = 'Enter a limit greater than zero.';
  } else if (limit > 99999999.99) {
    errors.amountLimit = 'That amount is too large.';
  }

  const threshold = Number(alertThreshold);
  if (!alertThreshold || !Number.isInteger(threshold) || threshold < 1 || threshold > 100) {
    errors.alertThreshold = 'Enter a whole number from 1 to 100.';
  }
  return errors;
}

export default function BudgetFormPage() {
  const { id } = useParams(); // present only on /budgets/:id/edit
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [period, setPeriod] = useState('monthly');
  const [amountLimit, setAmountLimit] = useState('');
  const [alertThreshold, setAlertThreshold] = useState('80');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const categoryData = await fetchCategories();
        if (cancelled) return;
        setCategories(categoryData.categories);

        if (isEdit) {
          const data = await fetchBudget(id);
          if (cancelled) return;
          const { budget } = data;
          setCategoryId(budget.categoryId ? String(budget.categoryId) : '');
          setPeriod(budget.period);
          setAmountLimit(String(budget.amountLimit));
          setAlertThreshold(String(budget.alertThreshold));
        }
      } catch (err) {
        if (!cancelled) setServerError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validate({ amountLimit, alertThreshold });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      categoryId: categoryId ? Number(categoryId) : null, // null = all spending
      period,
      amountLimit: Number(amountLimit),
      alertThreshold: Number(alertThreshold),
    };

    setServerError('');
    setSubmitting(true);
    try {
      if (isEdit) {
        await updateBudget(id, payload);
      } else {
        await createBudget(payload);
      }
      navigate('/budgets', {
        state: { flash: isEdit ? 'Budget updated.' : 'Budget created.' },
      });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p className="page-message">Loading...</p>;
  }

  return (
    <>
      <div className="page-title">
        <h1>{isEdit ? 'Edit budget' : 'Add budget'}</h1>
        <p>Choose what the limit covers and how often it resets.</p>
      </div>

      <div className="form-card">
        <form onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="alert alert-error" role="alert">
              {serverError}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="categoryId">Applies to</label>
            <select id="categoryId" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">All spending (overall budget)</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name} only
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="period">Resets</label>
            <select id="period" value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="monthly">Every month</option>
              <option value="weekly">Every week (Monday to Sunday)</option>
            </select>
          </div>

          <FormField
            id="amountLimit"
            label="Limit (₱)"
            type="number"
            value={amountLimit}
            onChange={(e) => setAmountLimit(e.target.value)}
            error={errors.amountLimit}
            placeholder="0.00"
          />
          <FormField
            id="alertThreshold"
            label="Warn me at (%)"
            type="number"
            value={alertThreshold}
            onChange={(e) => setAlertThreshold(e.target.value)}
            error={errors.alertThreshold}
            hint="You get a warning when spending reaches this percent of the limit."
          />

          <div className="form-actions">
            <button type="submit" className="button-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create budget'}
            </button>
            <Link to="/budgets" className="button-secondary">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </>
  );
}