import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { logActivity } from '../services/activityLog.js';
import { sendPasswordResetEmail } from '../services/mailer.js';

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
  

// ---------------------------------------------------------------------
// Forgot password / reset password
// ---------------------------------------------------------------------
const RESET_MINUTES = 60;

// Only a SHA-256 hash of the token is stored, so a copy of the database
// cannot be used to reset anyone's password.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Creates the table on first use, so older databases keep working without re-importing.
let resetTableReady = false;
async function ensureResetTable() {
  if (resetTableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id    INT UNSIGNED NOT NULL,
      token_hash CHAR(64) NOT NULL,
      expires_at DATETIME NOT NULL,
      used_at    DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_password_resets_token (token_hash),
      KEY idx_password_resets_user (user_id),
      CONSTRAINT fk_password_resets_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  resetTableReady = true;
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    await ensureResetTable();

    const [rows] = await pool.query('SELECT id, full_name, status FROM users WHERE email = ?', [
      email,
    ]);
    const user = rows[0];

    if (user && user.status === 'active') {
      const token = crypto.randomBytes(32).toString('hex');

      // Only the newest link works.
      await pool.query('DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL', [
        user.id,
      ]);
      await pool.query(
        'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))',
        [user.id, hashToken(token), RESET_MINUTES]
      );

      const base = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
      await sendPasswordResetEmail(email, user.full_name, `${base}/reset-password?token=${token}`);
      await logActivity(user.id, 'PASSWORD_RESET_REQUESTED', null);
    }

    // Same answer whether or not the email exists, so nobody can probe for accounts.
    res.json({
      message: 'If an account with that email exists, a reset link has been sent to it.',
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    await ensureResetTable();

    const [rows] = await pool.query(
      'SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()',
      [hashToken(token)]
    );
    const reset = rows[0];
    if (!reset) {
      return res
        .status(400)
        .json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
      passwordHash,
      reset.user_id,
    ]);
    await pool.query('UPDATE password_resets SET used_at = NOW() WHERE id = ?', [reset.id]);
    await logActivity(reset.user_id, 'PASSWORD_RESET', null);

    res.json({ message: 'Your password has been reset. You can now log in.' });
  } catch (err) {
    next(err);
  }
}
