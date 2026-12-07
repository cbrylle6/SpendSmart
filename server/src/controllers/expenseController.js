import pool from '../config/db.js';
import { logActivity } from '../services/activityLog.js';
import { checkBudgetAlerts } from '../services/budgetService.js';

// DATE_FORMAT keeps the date as plain text like "2026-11-27".
// Without it, time zones can shift the date by a day.
const SELECT_EXPENSE = `
  SELECT e.id, e.description, e.amount,
         DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS expense_date,
         e.category_id, c.name AS category_name, c.color AS category_color
  FROM expenses e
  JOIN categories c ON c.id = e.category_id`;

function formatExpense(row) {
  return {
    id: row.id,
    description: row.description,
    amount: Number(row.amount), // MySQL returns DECIMAL as text
    expenseDate: row.expense_date,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryColor: row.category_color,
  };
}

// Always filters by user_id so students can only reach their own expenses.
async function findExpense(id, userId) {
  const [rows] = await pool.query(`${SELECT_EXPENSE} WHERE e.id = ? AND e.user_id = ?`, [
    id,
    userId,
  ]);
  return rows[0] ? formatExpense(rows[0]) : null;
}

async function categoryExists(id) {
  const [rows] = await pool.query('SELECT id FROM categories WHERE id = ?', [id]);
  return rows.length > 0;
}

export async function listExpenses(req, res, next) {
  try {
    const { search, categoryId, from, to } = req.query;
    const where = ['e.user_id = ?'];
    const params = [req.user.id];

    if (search) {
      where.push("e.description LIKE ? ESCAPE '\\\\'");
      params.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
    }
    if (categoryId) {
      where.push('e.category_id = ?');
      params.push(Number(categoryId));
    }
    if (from) {
      where.push('e.expense_date >= ?');
      params.push(from);
    }
    if (to) {
      where.push('e.expense_date <= ?');
      params.push(to);
    }

    const [rows] = await pool.query(
      `${SELECT_EXPENSE} WHERE ${where.join(' AND ')}
       ORDER BY e.expense_date DESC, e.id DESC LIMIT 500`,
      params
    );
    res.json({ expenses: rows.map(formatExpense) });
  } catch (err) {
    next(err);
  }
}

export async function getExpense(req, res, next) {
  try {
    const expense = await findExpense(req.params.id, req.user.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found.' });
    }
    res.json({ expense });
  } catch (err) {
    next(err);
  }
}

export async function createExpense(req, res, next) {
  try {
    const {
      description,
      amount,
      categoryId,
      expenseDate,
      aiPredictedCategoryId = null,
      aiConfidence = null,
    } = req.body;

    if (!(await categoryExists(categoryId))) {
      return res.status(400).json({ message: 'The selected category does not exist.' });
    }
    if (aiPredictedCategoryId !== null && !(await categoryExists(aiPredictedCategoryId))) {
      return res.status(400).json({ message: 'The predicted category does not exist.' });
    }

    // Used by the AI feature later: records whether the student changed the prediction.
    const aiWasCorrected =
      aiPredictedCategoryId !== null && aiPredictedCategoryId !== categoryId ? 1 : 0;

    const [result] = await pool.query(
      `INSERT INTO expenses
         (user_id, category_id, description, amount, expense_date,
          ai_predicted_category_id, ai_confidence, ai_was_corrected)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        categoryId,
        description,
        amount,
        expenseDate,
        aiPredictedCategoryId,
        aiConfidence,
        aiWasCorrected,
      ]
    );

    const expense = await findExpense(result.insertId, req.user.id);
    await logActivity(req.user.id, 'EXPENSE_ADDED', `${description} (${amount})`);
    await checkBudgetAlerts(req.user.id);
    res.status(201).json({ message: 'Expense added.', expense });
  } catch (err) {
    next(err);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const { description, amount, categoryId, expenseDate } = req.body;

    const existing = await findExpense(req.params.id, req.user.id);
    if (!existing) {
      return res.status(404).json({ message: 'Expense not found.' });
    }
    if (!(await categoryExists(categoryId))) {
      return res.status(400).json({ message: 'The selected category does not exist.' });
    }

    await pool.query(
      `UPDATE expenses
       SET category_id = ?, description = ?, amount = ?, expense_date = ?
       WHERE id = ? AND user_id = ?`,
      [categoryId, description, amount, expenseDate, req.params.id, req.user.id]
    );

    const expense = await findExpense(req.params.id, req.user.id);
    await logActivity(req.user.id, 'EXPENSE_UPDATED', `${description} (${amount})`);
    await checkBudgetAlerts(req.user.id);
    res.json({ message: 'Expense updated.', expense });
  } catch (err) {
    next(err);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const [result] = await pool.query('DELETE FROM expenses WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Expense not found.' });
    }
    await logActivity(req.user.id, 'EXPENSE_DELETED', `Expense #${req.params.id}`);
    res.json({ message: 'Expense deleted.' });
  } catch (err) {
    next(err);
  }
}