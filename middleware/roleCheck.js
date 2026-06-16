const db = require('../database');

// Super admins who can see ALL department data
const SUPER_ADMIN_EMAILS = [
  'marvinkahonge@gmail.com',    // Marvin Kahonge
  'mikemisiko75@gmail.com',     // Mike Ross (founder)
  'queentamara278@gmail.com',   // Kimberley Tamara (exec coordinator)
];

function isSuperAdmin(user) {
  if (!user) return false;
  return (
    user.role === 'founder' ||
    user.role === 'exec_coordinator' ||
    SUPER_ADMIN_EMAILS.includes(user.email)
  );
}

function isDeptHeadOf(req, res, next) {
  const user = req.session.user;
  if (!user) return res.redirect('/login');
  if (isSuperAdmin(user)) return next();          // super admins pass through

  const deptId = parseInt(req.params.deptId) || parseInt(req.body.deptId);
  if (!deptId) return res.status(400).send('Department ID missing');

  db.get(`SELECT role, department_id FROM users WHERE id = ?`, [user.id], (err, row) => {
    if (err || !row) return res.status(403).send('Forbidden');
    if (row.role === 'dept_head' && row.department_id === deptId) return next();
    res.status(403).send('Access denied: not your department');
  });
}

function isFounderOrExec(req, res, next) {
  const user = req.session.user;
  if (user && isSuperAdmin(user)) return next();
  res.status(403).send('Admin access required');
}

module.exports = { isDeptHeadOf, isFounderOrExec, isSuperAdmin, SUPER_ADMIN_EMAILS };
