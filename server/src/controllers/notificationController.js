import pool from '../config/db.js';

export async function listNotifications(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, type, message, is_read, created_at FROM notifications
       WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 15`,
      [req.user.id]
    );
    const [countRows] = await pool.query(
      'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0',
      [req.user.id]
    );

    res.json({
      notifications: rows.map((r) => ({
        id: r.id,
        type: r.type,
        message: r.message,
        isRead: Boolean(r.is_read),
        createdAt: r.created_at,
      })),
      unreadCount: countRows[0].total,
    });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req, res, next) {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [
      req.user.id,
    ]);
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
}