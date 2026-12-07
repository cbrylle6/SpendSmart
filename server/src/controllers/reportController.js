import pool from '../config/db.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Parses "YYYY-MM-DD" as a local date (no time zone shifts).
function parseIso(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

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

// How each expense date is turned into a period key. These are fixed strings,
// never built from user input, so they are safe to put inside the query.
const BUCKET_SQL = {
  day: "DATE_FORMAT(expense_date, '%Y-%m-%d')",
  week: "DATE_FORMAT(DATE_SUB(expense_date, INTERVAL WEEKDAY(expense_date) DAY), '%Y-%m-%d')", // Monday
  month: "DATE_FORMAT(expense_date, '%Y-%m')",
};

// Every period key in the range, so periods with no spending still appear as 0.
function buildKeys(group, fromDate, toDate) {
  const keys = [];

  if (group === 'day') {
    for (let d = new Date(fromDate); d <= toDate; d = addDays(d, 1)) {
      keys.push(toIso(d));
    }
  } else if (group === 'week') {
    let d = addDays(fromDate, -((fromDate.getDay() + 6) % 7)); // back to Monday
    while (d <= toDate) {
      keys.push(toIso(d));
      d = addDays(d, 7);
    }
  } else {
    let year = fromDate.getFullYear();
    let month = fromDate.getMonth();
    const endYear = toDate.getFullYear();
    const endMonth = toDate.getMonth();
    while (year < endYear || (year === endYear && month <= endMonth)) {
      keys.push(`${year}-${String(month + 1).padStart(2, '0')}`);
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
    }
  }
  return keys;
}

export async function getReport(req, res, next) {
  try {
    const { from, to, group } = req.query;
    const fromDate = parseIso(from);
    const toDate = parseIso(to);

    if (fromDate > toDate) {
      return res.status(400).json({ message: 'The start date must be on or before the end date.' });
    }

    const days = Math.round((toDate - fromDate) / DAY_MS) + 1;
    if (days > 366) {
      return res.status(400).json({ message: 'Choose a range of one year or less.' });
    }
    if (group === 'day' && days > 92) {
      return res.status(400).json({
        message: 'The daily view supports up to 92 days. Choose a shorter range or switch to weekly or monthly.',
      });
    }

    const userId = req.user.id;
    const bucket = BUCKET_SQL[group];

    const [[seriesRows], [categoryRows]] = await Promise.all([
      pool.query(
        `SELECT ${bucket} AS bucket, SUM(amount) AS total, COUNT(*) AS expense_count
         FROM expenses
         WHERE user_id = ? AND expense_date BETWEEN ? AND ?
         GROUP BY bucket
         ORDER BY bucket`,
        [userId, from, to]
      ),
      pool.query(
        `SELECT c.id, c.name, c.color, SUM(e.amount) AS total, COUNT(*) AS expense_count
         FROM expenses e JOIN categories c ON c.id = e.category_id
         WHERE e.user_id = ? AND e.expense_date BETWEEN ? AND ?
         GROUP BY c.id, c.name, c.color
         ORDER BY total DESC`,
        [userId, from, to]
      ),
    ]);

    const found = Object.fromEntries(seriesRows.map((r) => [r.bucket, r]));
    const series = buildKeys(group, fromDate, toDate).map((key) => ({
      key,
      total: found[key] ? Number(found[key].total) : 0,
      count: found[key] ? Number(found[key].expense_count) : 0,
    }));

    const categories = categoryRows.map((r) => ({
      id: r.id,
      name: r.name,
      color: r.color,
      amount: Number(r.total),
      count: Number(r.expense_count),
    }));

    const total = series.reduce((sum, item) => sum + item.total, 0);
    const count = series.reduce((sum, item) => sum + item.count, 0);

    res.json({
      range: { from, to, group, days },
      summary: {
        total,
        count,
        averagePerDay: total / days,
        topCategory: categories[0] ? { name: categories[0].name, amount: categories[0].amount } : null,
      },
      series,
      categories,
    });
  } catch (err) {
    next(err);
  }
}