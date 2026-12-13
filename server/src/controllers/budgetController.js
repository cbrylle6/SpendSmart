import pool from '../config/db.js';
import { checkBudgetAlerts, getBudgetsWithUsage } from '../services/budgetService.js';
import { logActivity } from '../services/activityLog.js';

async function categoryExists(id) {
  const [rows] = await pool.query('SELECT id FROM categories WHERE id = ?', [id]);
  return rows.length > 0;
}
//
// Only one budget is allowed per user + category + period.
async function isDuplicate(userId, categoryId, period, excludeId = null) {
  const params = [userId, period];
  let sql = 'SELECT id FROM budgets WHERE user_id = ? AND period = ?';
  if (categoryId === null) {
    sql += ' AND category_id IS NULL';
  } else {
    sql += ' AND category_id = ?';
    params.push(categoryId);
  }
  if (excludeId) {
    sql += ' AND id <> ?';
    params.push(excludeId);
  }
  const [rows] = await pool.query(sql, params);
  return rows.length > 0;
}

function duplicateMessage(categoryId, period) {
  const target = categoryId === null ? 'all spending' : 'this category';
  return `You already have a ${period} budget for ${target}. Edit that one instead.`;
}

export async function listBudgets(req, res, next) {
  try {
    res.json({ budgets: await getBudgetsWithUsage(req.user.id) });
  } catch (err) {
    next(err);
  }
}

export async function getBudget(req, res, next) {
  try {
    const [budget] = await getBudgetsWithUsage(req.user.id, req.params.id);
    if (!budget) {
      return res.status(404).json({ message: 'Budget not found.' });
    }
    res.json({ budget });
  } catch (err) {
    next(err);
  }
}

export async function createBudget(req, res, next) {
  try {
    const userId = req.user.id;
    const categoryId = req.body.categoryId ?? null;
    const { period, amountLimit, alertThreshold } = req.body;

    if (categoryId !== null && !(await categoryExists(categoryId))) {
      return res.status(400).json({ message: 'The selected category does not exist.' });
    }
    if (await isDuplicate(userId, categoryId, period)) {
      return res.status(409).json({ message: duplicateMessage(categoryId, period) });
    }

    const [result] = await pool.query(
      `INSERT INTO budgets (user_id, category_id, period, amount_limit, alert_threshold)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, categoryId, period, amountLimit, alertThreshold]
    );

    await checkBudgetAlerts(userId);
    const [budget] = await getBudgetsWithUsage(userId, result.insertId);
    await logActivity(userId, 'BUDGET_ADDED', `${period} budget ${amountLimit}`);
    res.status(201).json({ message: 'Budget created.', budget });
  } catch (err) {
    next(err);
  }
}

export async function updateBudget(req, res, next) {
  try {
    const userId = req.user.id;
    const categoryId = req.body.categoryId ?? null;
    const { period, amountLimit, alertThreshold } = req.body;

    const [existing] = await getBudgetsWithUsage(userId, req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Budget not found.' });
    }
    if (categoryId !== null && !(await categoryExists(categoryId))) {
      return res.status(400).json({ message: 'The selected category does not exist.' });
    }
    if (await isDuplicate(userId, categoryId, period, req.params.id)) {
      return res.status(409).json({ message: duplicateMessage(categoryId, period) });
    }

    await pool.query(
      `UPDATE budgets
       SET category_id = ?, period = ?, amount_limit = ?, alert_threshold = ?
       WHERE id = ? AND user_id = ?`,
      [categoryId, period, amountLimit, alertThreshold, req.params.id, userId]
    );

    await checkBudgetAlerts(userId);
    const [budget] = await getBudgetsWithUsage(userId, req.params.id);
    await logActivity(userId, 'BUDGET_UPDATED', `Budget #${req.params.id}`);
    res.json({ message: 'Budget updated.', budget });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(req, res, next) {
  try {
    const [result] = await pool.query('DELETE FROM budgets WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Budget not found.' });
    }
    await logActivity(req.user.id, 'BUDGET_DELETED', `Budget #${req.params.id}`);
    res.json({ message: 'Budget deleted.' });
  } catch (err) {
    next(err);
  }
}