import pool from '../config/db.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Date helpers use the computer's local time, so "today" matches the user's day.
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

export async function getDashboard(req, res, next) {
  try {
    const userId = req.user.id;

    const today = new Date();
    const todayIso = toIso(today);
    const monthStart = toIso(new Date(today.getFullYear(), today.getMonth(), 1));
    const monthEnd = toIso(new Date(today.getFullYear(), today.getMonth() + 1, 0));
    const weekStartDate = addDays(today, -((today.getDay() + 6) % 7)); // Monday
    const weekStart = toIso(weekStartDate);
    const weekEnd = toIso(addDays(weekStartDate, 6));
    const sixMonthsStart = toIso(new Date(today.getFullYear(), today.getMonth() - 5, 1));

    const [
      [monthRows],
      [budgetRows],
      [weekRows],
      [monthlyRows],
      [categoryRows],
      [transactionRows],
      [notificationRows],
    ] = await Promise.all([
      // 1. Total spent this month
      pool.query(
        `SELECT COALESCE(SUM(amount), 0) AS total FROM expenses
         WHERE user_id = ? AND expense_date BETWEEN ? AND ?`,
        [userId, monthStart, monthEnd]
      ),
      // 2. The overall monthly budget (not tied to one category)
      pool.query(
        `SELECT amount_limit FROM budgets
         WHERE user_id = ? AND category_id IS NULL AND period = 'monthly' AND is_active = 1
         ORDER BY id DESC LIMIT 1`,
        [userId]
      ),
      // 3. Spending per day this week
      pool.query(
        `SELECT DATE_FORMAT(expense_date, '%Y-%m-%d') AS d, SUM(amount) AS total
         FROM expenses WHERE user_id = ? AND expense_date BETWEEN ? AND ?
         GROUP BY d`,
        [userId, weekStart, weekEnd]
      ),
      // 4. Spending per month for the last 6 months
      pool.query(
        `SELECT DATE_FORMAT(expense_date, '%Y-%m') AS ym, SUM(amount) AS total
         FROM expenses WHERE user_id = ? AND expense_date BETWEEN ? AND ?
         GROUP BY ym`,
        [userId, sixMonthsStart, monthEnd]
      ),
      // 5. This month's spending per category
      pool.query(
        `SELECT c.id, c.name, c.color, SUM(e.amount) AS total
         FROM expenses e JOIN categories c ON c.id = e.category_id
         WHERE e.user_id = ? AND e.expense_date BETWEEN ? AND ?
         GROUP BY c.id, c.name, c.color
         ORDER BY total DESC`,
        [userId, monthStart, monthEnd]
      ),
      // 6. The 8 most recent expenses
      pool.query(
        `SELECT e.id, e.description, e.amount,
                DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS expense_date,
                c.name AS category_name, c.color AS category_color
         FROM expenses e JOIN categories c ON c.id = e.category_id
         WHERE e.user_id = ?
         ORDER BY e.expense_date DESC, e.id DESC LIMIT 8`,
        [userId]
      ),
      // 7. Unread notifications
      pool.query('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0', [
        userId,
      ]),
    ]);

    // Week chart: Monday to Sunday. Days that have not happened yet are null (no line drawn).
    const weekTotals = Object.fromEntries(weekRows.map((r) => [r.d, Number(r.total)]));
    const week = DAY_NAMES.map((label, index) => {
      const dayIso = toIso(addDays(weekStartDate, index));
      return {
        label,
        amount: dayIso > todayIso ? null : weekTotals[dayIso] || 0,
      };
    });
    const weekExpenses = week.reduce((sum, day) => sum + (day.amount || 0), 0);

    // Month chart: the last 6 months, including this one.
    const monthTotals = Object.fromEntries(monthlyRows.map((r) => [r.ym, Number(r.total)]));
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({ label: MONTH_NAMES[d.getMonth()], amount: monthTotals[key] || 0 });
    }

    res.json({
      unreadNotifications: notificationRows[0].total,
      summary: {
        monthlyBudget: budgetRows[0] ? Number(budgetRows[0].amount_limit) : 0,
        totalExpenses: Number(monthRows[0].total),
        weekExpenses,
      },
      overview: { week, months },
      categories: categoryRows.map((r) => ({
        id: r.id,
        name: r.name,
        color: r.color,
        amount: Number(r.total),
      })),
      transactions: transactionRows.map((r) => ({
        id: r.id,
        name: r.description,
        category: r.category_name,
        categoryColor: r.category_color,
        date: r.expense_date,
        amount: Number(r.amount),
      })),
    });
  } catch (err) {
    next(err);
  }
}