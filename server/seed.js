import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from './src/config/db.js';

// TEST accounts only. Passwords are hashed before they go into the database.
const users = [
  { fullName: 'Maria Santos', email: 'student@spendsmart.test', password: 'Student123!', role: 'student' },
  { fullName: 'Admin User', email: 'admin@spendsmart.test', password: 'Admin123!', role: 'admin' },
];

// [description, category, days ago, amount]
const sampleExpenses = [
  ['Jollibee lunch', 'Food', 0, 185],
  ['Jeepney fare', 'Transportation', 0, 26],
  ['Notebook and ballpen', 'School Supplies', 1, 145],
  ['Mobile data load', 'Communication', 1, 100],
  ['Printing assignment', 'School Expenses', 2, 60],
  ['Movie ticket', 'Entertainment', 3, 280],
  ['Milk tea', 'Food', 4, 120],
  ['Tricycle fare', 'Transportation', 4, 40],
  ['Rice meal at canteen', 'Food', 5, 95],
  ['Grab ride home', 'Transportation', 6, 210],
  ['Group project materials', 'School Supplies', 7, 320],
  ['Pharmacy vitamins', 'Health', 8, 250],
  ['Boarding house electric share', 'Bills', 9, 400],
  ['Siomai rice', 'Food', 10, 75],
  ['Photocopy reviewer', 'School Expenses', 11, 45],
  ['Spotify student plan', 'Entertainment', 12, 69],
  ['Groceries', 'Food', 13, 540],
  ['Load promo', 'Communication', 14, 50],
];

// Returns a date like "2026-11-20", counting back from today (local time).
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

async function seed() {
  const [categoryRows] = await pool.query('SELECT id, name FROM categories');
  const categoryId = Object.fromEntries(categoryRows.map((c) => [c.name, c.id]));
  if (!categoryId.Food) {
    throw new Error('The categories table is empty. Import database/spendsmart_db.sql first.');
  }

  const ids = {};
  for (const u of users) {
    // Remove the old copy so the seed can be run again. Related rows are deleted too.
    await pool.query('DELETE FROM users WHERE email = ?', [u.email]);
    const hash = await bcrypt.hash(u.password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [u.fullName, u.email, hash, u.role]
    );
    ids[u.role] = result.insertId;
  }

  const studentId = ids.student;

  const expenseRows = sampleExpenses.map(([description, category, ago, amount]) => [
    studentId,
    categoryId[category],
    description,
    amount,
    daysAgo(ago),
  ]);
  await pool.query(
    'INSERT INTO expenses (user_id, category_id, description, amount, expense_date) VALUES ?',
    [expenseRows]
  );

  await pool.query(
    'INSERT INTO budgets (user_id, category_id, period, amount_limit) VALUES (?, NULL, ?, ?), (?, ?, ?, ?)',
    [studentId, 'monthly', 10000, studentId, categoryId.Food, 'weekly', 1500]
  );

  await pool.query('INSERT INTO notifications (user_id, type, message) VALUES (?, ?, ?)', [
    studentId,
    'info',
    'Welcome to SpendSmart! Add your expenses to start tracking your budget.',
  ]);

  console.log('Seed complete. Test accounts:');
  for (const u of users) {
    console.log(`  ${u.role}: ${u.email} / ${u.password}`);
  }
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());