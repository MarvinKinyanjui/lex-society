/**
 * audit.js — middleware helper
 * Call logAction(req, action, entityType, entityId, detail) anywhere in routes
 */
const db = require('../database');

function logAction(req, action, entityType = null, entityId = null, detail = null) {
  const user = req.session && req.session.user;
  if (!user) return;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  db.run(
    `INSERT INTO audit_log (user_id, user_name, user_email, user_role, action, entity_type, entity_id, detail, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [user.id, user.name, user.email, user.role, action, entityType, entityId, detail, ip],
    err => { if (err) console.error('Audit log error:', err.message); }
  );
}

function updateLastLogin(userId) {
  db.run(`UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?`, [userId]);
}

/**
 * logLogin(user, ip) — records a login event in the audit log and
 * updates the user's last_login timestamp.
 */
function logLogin(user, ip) {
  if (!user) return;
  updateLastLogin(user.id);
  db.run(
    `INSERT INTO audit_log (user_id, user_name, user_email, user_role, action, entity_type, entity_id, detail, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [user.id, user.name, user.email, user.role, 'LOGIN', 'user', user.id, 'User logged in', ip],
    err => { if (err) console.error('Audit log error:', err.message); }
  );
}

module.exports = { logAction, updateLastLogin, logLogin };