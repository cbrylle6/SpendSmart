import pool from '../config/db.js';

// Records an event (LOGIN, REGISTER...) for the Admin Dashboard.
// A logging failure should never break the request, so errors are only printed.
export async function logActivity(userId, action, details = null) {
  try {
    await pool.query('INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)', [
      userId,
      action,
      details,
    ]);
  } catch (err) {
    console.error('Could not write activity log:', err.message);
  }
}