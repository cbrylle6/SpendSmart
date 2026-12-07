import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

// Protects a route: the request must carry "Authorization: Bearer <token>".
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'Please log in to continue.' });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
    }

    // Check the account still exists and is not suspended.
    const [rows] = await pool.query('SELECT id, role, status FROM users WHERE id = ?', [
      payload.id,
    ]);
    if (rows.length === 0 || rows[0].status !== 'active') {
      return res.status(401).json({ message: 'This account is no longer active.' });
    }

    req.user = { id: rows[0].id, role: rows[0].role };
    next();
  } catch (err) {
    next(err);
  }
}

// Use after requireAuth for admin-only routes.
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Only administrators can do this.' });
  }
  next();
}