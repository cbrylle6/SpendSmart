import pool from '../config/db.js';

function toIso(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

// The current week (Monday to Sunday) and the current calendar month, as "YYYY-MM-DD".
function currentPeriods() {
  const today = new Date();
  const weekStartDate = addDays(today, -((today.getDay() + 6) % 7));
  return {
    weekStart: toIso(weekStartDate),
    weekEnd: toIso(addDays(weekStartDate, 6)),
    monthStart: toIso(new Date(today.getFullYear(), today.getMonth(), 1)),
    monthEnd: toIso(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
  };
}

function formatPeso(amount) {
  return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Returns the user's budgets, each with how much was spent in its current period.
// Pass budgetId to get just one.
export async function getBudgetsWithUsage(userId, budgetId = null) {
  const p = currentPeriods();
  const params = [p.weekStart, p.monthStart, p.weekEnd, p.monthEnd, userId];
  let where = 'b.user_id = ?';
  if (budgetId) {
    where += ' AND b.id = ?';
    params.push(budgetId);
  }

  const [rows] = await pool.query(
    `SELECT b.id, b.category_id, b.period, b.amount_limit, b.alert_threshold,
            c.name AS category_name, c.color AS category_color,
            COALESCE((
              SELECT SUM(e.amount) FROM expenses e
              WHERE e.user_id = b.user_id
                AND e.expense_date BETWEEN IF(b.period = 'weekly', ?, ?) AND IF(b.period = 'weekly', ?, ?)
                AND (b.category_id IS NULL OR e.category_id = b.category_id)
            ), 0) AS spent
     FROM budgets b
     LEFT JOIN categories c ON c.id = b.category_id
     WHERE ${where}
     ORDER BY b.period DESC, (b.category_id IS NOT NULL), c.name`,
    params
  );

  return rows.map((r) => {
    const limit = Number(r.amount_limit);
    const spent = Number(r.spent);
    const percent = limit > 0 ? (spent / limit) * 100 : 0;
    let status = 'ok';
    if (spent > limit) status = 'exceeded';
    else if (percent >= r.alert_threshold) status = 'warning';

    return {
      id: r.id,
      categoryId: r.category_id,
      categoryName: r.category_name,
      categoryColor: r.category_color,
      period: r.period,
      amountLimit: limit,
      alertThreshold: r.alert_threshold,
      spent,
      remaining: limit - spent,
      percent,
      status,
      periodStart: r.period === 'weekly' ? p.weekStart : p.monthStart,
      periodEnd: r.period === 'weekly' ? p.weekEnd : p.monthEnd,
    };
  });
}

// Creates a notification when a budget is near or over its limit.
// Each kind is created only once per budget per period.
export async function checkBudgetAlerts(userId) {
  try {
    const budgets = await getBudgetsWithUsage(userId);

    for (const b of budgets) {
      if (b.status === 'ok') continue;

      const type = b.status === 'exceeded' ? 'budget_exceeded' : 'budget_warning';
      const [existing] = await pool.query(
        `SELECT id FROM notifications
         WHERE user_id = ? AND budget_id = ? AND type = ? AND created_at >= ? LIMIT 1`,
        [userId, b.id, type, `${b.periodStart} 00:00:00`]
      );
      if (existing.length > 0) continue;

      const name = b.categoryName ? `${b.period} ${b.categoryName} budget` : `${b.period} budget`;
      const message =
        b.status === 'exceeded'
          ? `You have gone over your ${name}: ${formatPeso(b.spent)} spent of ${formatPeso(b.amountLimit)}.`
          : `You have used ${Math.round(b.percent)}% of your ${name} (${formatPeso(b.spent)} of ${formatPeso(b.amountLimit)}).`;

      await pool.query(
        'INSERT INTO notifications (user_id, budget_id, type, message) VALUES (?, ?, ?, ?)',
        [userId, b.id, type, message]
      );
    }
  } catch (err) {
    // A problem here must never stop an expense from being saved.
    console.error('Could not check budget alerts:', err.message);
  }
}