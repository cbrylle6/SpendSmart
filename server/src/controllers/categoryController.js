import pool from '../config/db.js';

export async function listCategories(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT id, name, color FROM categories ORDER BY name');
    res.json({ categories: rows });
  } catch (err) {
    next(err);
  }
}
//
function toIso(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Every category with the logged-in user's spending in it.
// LEFT JOIN keeps categories the user has not used yet (their totals are 0).
export async function categorySummary(req, res, next) {
  try {
    const today = new Date();
    const monthStart = toIso(new Date(today.getFullYear(), today.getMonth(), 1));
    const monthEnd = toIso(new Date(today.getFullYear(), today.getMonth() + 1, 0));

    const [rows] = await pool.query(
      `SELECT c.id, c.name, c.color,
              COALESCE(SUM(CASE WHEN e.expense_date BETWEEN ? AND ? THEN e.amount END), 0) AS month_total,
              COUNT(CASE WHEN e.expense_date BETWEEN ? AND ? THEN 1 END) AS month_count,
              COALESCE(SUM(e.amount), 0) AS all_time_total
       FROM categories c
       LEFT JOIN expenses e ON e.category_id = c.id AND e.user_id = ?
       GROUP BY c.id, c.name, c.color
       ORDER BY c.name`,
      [monthStart, monthEnd, monthStart, monthEnd, req.user.id]
    );

    res.json({
      categories: rows.map((r) => ({
        id: r.id,
        name: r.name,
        color: r.color,
        monthTotal: Number(r.month_total),
        monthCount: Number(r.month_count),
        allTimeTotal: Number(r.all_time_total),
      })),
    });
  } catch (err) {
    next(err);
  }
}