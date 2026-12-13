import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FormField from '../components/auth/FormField';
import {
  createExpense,
  fetchCategories,
  fetchExpense,
  updateExpense,
} from '../services/expenseService';
import { predictCategoryRequest } from '../services/predictionService';
import { todayIso } from '../utils/dates';
import '../styles/ai.css';

const MIN_CHARS = 3; // the AI starts after this many characters
const DEBOUNCE_MS = 600; // wait until the student pauses typing
const AUTO_SELECT_MIN = 0.4; // below this confidence the AI mentions its guess but does not choose
//
const percent = (value) => `${Math.round(value * 100)}%`;

function validate({ description, amount, categoryId, expenseDate }) {
  const errors = {};

  const text = description.trim();
  if (text.length < 2) errors.description = 'Description must be at least 2 characters.';
  else if (text.length > 255) errors.description = 'Description must be 255 characters or fewer.';

  const value = Number(amount);
  if (!amount || Number.isNaN(value) || value <= 0) {
    errors.amount = 'Enter an amount greater than zero.';
  } else if (value > 99999999.99) {
    errors.amount = 'That amount is too large.';
  }

  if (!categoryId) errors.categoryId = 'Choose a category.';
  if (!expenseDate) errors.expenseDate = 'Choose a date.';
  return errors;
}

export default function ExpenseFormPage() {
  const { id } = useParams(); // present only on /expenses/:id/edit
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayIso());
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // AI suggestion (only when adding a new expense)
  const [suggestion, setSuggestion] = useState(null); // { categoryId, categoryName, confidence }
  const [alternatives, setAlternatives] = useState([]);
  const [aiStatus, setAiStatus] = useState('idle'); // idle | loading | ready | unavailable
  // Becomes true once the student picks a category themselves. After that the AI never
  // changes the category on its own, it only shows its suggestion.
  const pickedByUser = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const categoryData = await fetchCategories();
        if (cancelled) return;
        setCategories(categoryData.categories);

        if (isEdit) {
          const data = await fetchExpense(id);
          if (cancelled) return;
          const { expense } = data;
          setDescription(expense.description);
          setAmount(String(expense.amount));
          setCategoryId(String(expense.categoryId));
          setExpenseDate(expense.expenseDate);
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

  // Ask the AI for a category whenever the description changes (after a short pause).
  useEffect(() => {
    if (isEdit) return undefined;

    const text = description.trim();
    if (text.length < MIN_CHARS) {
      setSuggestion(null);
      setAlternatives([]);
      setAiStatus('idle');
      if (!pickedByUser.current) setCategoryId('');
      return undefined;
    }

    setAiStatus('loading');
    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const data = await predictCategoryRequest(text);
        if (cancelled) return;

        setSuggestion(data.prediction);
        setAlternatives(data.alternatives);
        setAiStatus('ready');

        if (!pickedByUser.current) {
          if (data.prediction.confidence >= AUTO_SELECT_MIN) {
            setCategoryId(String(data.prediction.categoryId));
            setErrors((current) => ({ ...current, categoryId: undefined }));
          } else {
            setCategoryId(''); // not sure enough, so leave the choice to the student
          }
        }
      } catch {
        if (cancelled) return;
        setSuggestion(null);
        setAlternatives([]);
        setAiStatus('unavailable');
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [description, isEdit]);

  // Used by the dropdown and by the AI option buttons: the student's choice always wins.
  function chooseCategory(value) {
    pickedByUser.current = true;
    setCategoryId(String(value));
    setErrors((current) => ({ ...current, categoryId: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validate({ description, amount, categoryId, expenseDate });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      description: description.trim(),
      amount: Number(amount),
      categoryId: Number(categoryId),
      expenseDate,
    };

    // Record what the AI predicted, so we can tell later whether the student corrected it.
    if (!isEdit) {
      payload.aiPredictedCategoryId = suggestion ? suggestion.categoryId : null;
      payload.aiConfidence = suggestion ? suggestion.confidence : null;
    }

    setServerError('');
    setSubmitting(true);
    try {
      if (isEdit) {
        await updateExpense(id, payload);
      } else {
        await createExpense(payload);
      }
      navigate('/expenses', {
        state: { flash: isEdit ? 'Expense updated.' : 'Expense added.' },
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

  const options = suggestion ? [suggestion, ...alternatives] : [];
  const overridingAi =
    suggestion && categoryId && categoryId !== String(suggestion.categoryId);

  return (
    <>
      <div className="page-title">
        <h1>{isEdit ? 'Edit expense' : 'Add expense'}</h1>
        <p>{isEdit ? 'Change the details below and save.' : 'Record something you spent money on.'}</p>
      </div>

      <div className="form-card">
        <form onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div className="alert alert-error" role="alert">
              {serverError}
            </div>
          )}

          <FormField
            id="description"
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
            placeholder="e.g. Jollibee lunch"
            hint={isEdit ? undefined : 'The AI suggests a category as you type.'}
          />

          {!isEdit && aiStatus !== 'idle' && (
            <div
              className={`ai-box ${aiStatus === 'ready' ? '' : 'is-neutral'}`}
              aria-live="polite"
            >
              {aiStatus === 'loading' && (
                <p className="ai-line is-muted">AI is reading your description...</p>
              )}

              {aiStatus === 'unavailable' && (
                <p className="ai-line is-muted">
                  AI suggestions are not available right now. Choose a category yourself.
                </p>
              )}

              {aiStatus === 'ready' && suggestion && (
                <>
                  <p className="ai-line">
                    <span className="ai-tag">AI</span>
                    {suggestion.confidence >= AUTO_SELECT_MIN ? (
                      <span>
                        Suggested category: <strong>{suggestion.categoryName}</strong> (
                        {percent(suggestion.confidence)} sure)
                      </span>
                    ) : (
                      <span>
                        Not sure. Best guess: <strong>{suggestion.categoryName}</strong> (
                        {percent(suggestion.confidence)})
                      </span>
                    )}
                  </p>
                  <div className="ai-options" role="group" aria-label="Category options from the AI">
                    {options.map((option) => (
                      <button
                        key={option.categoryId}
                        type="button"
                        className={`ai-chip ${categoryId === String(option.categoryId) ? 'is-selected' : ''}`}
                        aria-pressed={categoryId === String(option.categoryId)}
                        onClick={() => chooseCategory(option.categoryId)}
                      >
                        {option.categoryName} {percent(option.confidence)}
                      </button>
                    ))}
                  </div>
                  {overridingAi && (
                    <p className="ai-note">
                      You chose a different category than the AI suggested. Your choice is what gets saved.
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          <FormField
            id="amount"
            label="Amount (₱)"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
            placeholder="0.00"
          />

          <div className={`form-field ${errors.categoryId ? 'has-error' : ''}`}>
            <label htmlFor="categoryId">Category</label>
            <select
              id="categoryId"
              value={categoryId}
              onChange={(e) => chooseCategory(e.target.value)}
              aria-invalid={Boolean(errors.categoryId)}
            >
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.categoryId && <p className="field-error">{errors.categoryId}</p>}
          </div>

          <FormField
            id="expenseDate"
            label="Date"
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            error={errors.expenseDate}
          />

          <div className="form-actions">
            <button type="submit" className="button-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Add expense'}
            </button>
            <Link to="/expenses" className="button-secondary">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </>
  );
}