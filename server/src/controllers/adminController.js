import pool from '../config/db.js';
import { logActivity } from '../services/activityLog.js';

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

// Only these events show their details to an admin.
// Expense and budget details (descriptions, amounts) belong to the student.
const PUBLIC_DETAIL_ACTIONS = new Set(['REGISTER', 'USER_SUSPENDED', 'USER_REACTIVATED']);

export async function getOverview(req, res, next) {
  try {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const chartStartDate = addDays(now, -13);
    const chartStart = `${toIso(chartStartDate)} 00:00:00`;

    const [[userRows], [expenseRows], [activeRows], [dailyRows]] = await Promise.all([
      pool.query(
        `SELECT COUNT(*) AS total,
                COALESCE(SUM(role = 'student'), 0) AS students,
                COALESCE(SUM(status = 'suspended'), 0) AS suspended,
                COALESCE(SUM(created_at >= ?), 0) AS new_week
         FROM users`,
        [weekAgo]
      ),
      pool.query('SELECT COUNT(*) AS total FROM expenses'),
      pool.query(
        `SELECT COUNT(DISTINCT user_id) AS total FROM activity_logs
         WHERE action = 'LOGIN' AND created_at >= ?`,
        [dayAgo]
      ),
      pool.query(
        `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS d, COUNT(*) AS total
         FROM activity_logs WHERE created_at >= ? GROUP BY d`,
        [chartStart]
      ),
    ]);

    const perDay = Object.fromEntries(dailyRows.map((r) => [r.d, Number(r.total)]));
    const activityByDay = [];
    for (let i = 0; i < 14; i += 1) {
      const key = toIso(addDays(chartStartDate, i));
      activityByDay.push({ key, total: perDay[key] || 0 });
    }

    res.json({
      stats: {
        totalUsers: Number(userRows[0].total),
        students: Number(userRows[0].students),
        suspended: Number(userRows[0].suspended),
        newThisWeek: Number(userRows[0].new_week),
        activeLast24h: Number(activeRows[0].total),
        expensesRecorded: Number(expenseRows[0].total),
      },
      activityByDay,
    });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { search, status } = req.query;
    const where = ['1 = 1'];
    const params = [];

    if (search) {
      where.push("(u.full_name LIKE ? ESCAPE '\\\\' OR u.email LIKE ? ESCAPE '\\\\')");
      const like = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      params.push(like, like);
    }
    if (status) {
      where.push('u.status = ?');
      params.push(status);
    }

    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role, u.status, u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM expenses e WHERE e.user_id = u.id) AS expense_count
       FROM users u
       WHERE ${where.join(' AND ')}
       ORDER BY u.created_at DESC, u.id DESC
       LIMIT 200`,
      params
    );

    res.json({
      users: rows.map((r) => ({
        id: r.id,
        fullName: r.full_name,
        email: r.email,
        role: r.role,
        status: r.status,
        expenseCount: Number(r.expense_count),
        createdAt: r.created_at,
        lastLoginAt: r.last_login_at,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function setUserStatus(req, res, next) {
  try {
    const id = req.params.id;
    const { status } = req.body;

    if (id === req.user.id) {
      return res.status(400).json({ message: 'You cannot change your own account status.' });
    }

    const [rows] = await pool.query('SELECT id, email, role FROM users WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (rows[0].role !== 'student') {
      return res
        .status(400)
        .json({ message: 'Only student accounts can be suspended or reactivated.' });
    }

    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, id]);

    const suspended = status === 'suspended';
    await logActivity(
      req.user.id,
      suspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      `${suspended ? 'Suspended' : 'Reactivated'} ${rows[0].email}`
    );

    res.json({
      message: suspended ? 'Account suspended.' : 'Account reactivated.',
      status,
    });
  } catch (err) {
    next(err);
  }
}

export async function listActivity(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.action, a.details, a.created_at, u.full_name, u.email
       FROM activity_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 30`
    );

    res.json({
      activity: rows.map((r) => ({
        id: r.id,
        action: r.action,
        details: PUBLIC_DETAIL_ACTIONS.has(r.action) ? r.details : null,
        createdAt: r.created_at,
        userName: r.full_name,
        userEmail: r.email,
      })),
    });
  } catch (err) {
    next(err);
  }
}