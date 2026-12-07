import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { logActivity } from '../services/activityLog.js';

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function register(req, res, next) {
  try {
    const { fullName, email, password } = req.body;

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    // The password is hashed with bcrypt; the plain password is never stored.
    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
      [fullName, email, passwordHash]
    );

    const user = { id: result.insertId, fullName, email, role: 'student' };
    await logActivity(user.id, 'REGISTER', `New account: ${email}`);

    res.status(201).json({
      message: 'Account created successfully.',
      token: signToken(user),
      user,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.query(
      'SELECT id, full_name, email, password_hash, role, status FROM users WHERE email = ?',
      [email]
    );
    const row = rows[0];

    // Same message for "no such email" and "wrong password" so attackers learn nothing.
    const passwordOk = row ? await bcrypt.compare(password, row.password_hash) : false;
    if (!passwordOk) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    if (row.status !== 'active') {
      return res
        .status(403)
        .json({ message: 'This account has been suspended. Contact an administrator.' });
    }

    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [row.id]);
    await logActivity(row.id, 'LOGIN', null);

    const user = { id: row.id, fullName: row.full_name, email: row.email, role: row.role };
    res.json({ message: 'Logged in successfully.', token: signToken(user), user });
  } catch (err) {
    next(err);
  }
}

// Returns the currently logged-in user (used by the React app on page load).
export async function me(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, full_name, email, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const row = rows[0];
    res.json({
      user: {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        role: row.role,
        createdAt: row.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
}
  export async function updateProfile(req, res, next) {
  try {
    const { fullName, email } = req.body;

    const [taken] = await pool.query('SELECT id FROM users WHERE email = ? AND id <> ?', [
      email,
      req.user.id,
    ]);
    if (taken.length > 0) {
      return res.status(409).json({ message: 'That email is already used by another account.' });
    }

    await pool.query('UPDATE users SET full_name = ?, email = ? WHERE id = ?', [
      fullName,
      email,
      req.user.id,
    ]);
    await logActivity(req.user.id, 'PROFILE_UPDATED', null);

    res.json({
      message: 'Profile updated.',
      user: { id: req.user.id, fullName, email, role: req.user.role },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'That email is already used by another account.' });
    }
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // The current password must be right before it can be changed.
    const passwordOk = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!passwordOk) {
      return res.status(400).json({ message: 'Your current password is incorrect.' });
    }
    if (currentPassword === newPassword) {
      return res
        .status(400)
        .json({ message: 'Choose a new password that is different from the current one.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, req.user.id]);
    await logActivity(req.user.id, 'PASSWORD_CHANGED', null);

    res.json({ message: 'Password changed.' });
  } catch (err) {
    next(err);
  }
}