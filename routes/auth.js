const express  = require('express');
const bcrypt   = require('bcrypt');
const db       = require('../database');
const { isGuest, isAuthenticated } = require('../middleware/auth');
const { logAction, updateLastLogin, logLogin } = require('../middleware/audit');
const router   = express.Router();

router.get('/signup', isGuest, (req, res) => {
  res.render('signup', { error: null });
});

router.post('/signup', isGuest, async (req, res) => {
  const { name, email, password, institution, phone } = req.body;
  if (!name || !email || !password)
    return res.render('signup', { error: 'Name, email and password are required.' });
  const hashed = await bcrypt.hash(password, 10);
  db.run(
    `INSERT INTO users (name, email, password, institution, role) VALUES (?,?,?,?,?)`,
    [name, email, hashed, institution || '', 'member'],
    function(err) {
      if (err) return res.render('signup', { error: 'An account with that email already exists.' });

      // Log the signup for audit/non-repudiation, using the new user's identity
      db.run(
        `INSERT INTO audit_log (user_id, user_name, user_email, user_role, action, entity_type, entity_id, detail, ip_address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          this.lastID, name, email, 'member', 'SIGNUP', 'user', this.lastID,
          `New member registered${institution ? ' from ' + institution : ''}`,
          req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown'
        ]
      );

      res.redirect('/auth/login');
    }
  );
});

router.get('/login', isGuest, (req, res) => {
  res.render('login', { error: req.query.error || null });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
    if (err || !user) return res.render('login', { error: 'Invalid email or password.' });
    const match = await bcrypt.compare(password, user.password);
    if (!match)       return res.render('login', { error: 'Invalid email or password.' });

    req.session.user = {
      id: user.id, name: user.name, email: user.email,
      role: user.role, department_id: user.department_id
    };

    // Log the login for non-repudiation
    logLogin(req.session.user, ip);

    if (user.role === 'dept_head')                                    return res.redirect('/admin/dept-head');
    if (user.role === 'founder' || user.role === 'exec_coordinator')  return res.redirect('/admin/founder');
    res.redirect('/member/dashboard');
  });
});

router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

router.get('/change-password', isAuthenticated, (req, res) => {
  res.render('change-password', { user: req.session.user, error: null, success: null });
});

router.post('/change-password', isAuthenticated, async (req, res) => {
  const { current_password, new_password, confirm_password } = req.body;
  if (new_password !== confirm_password)
    return res.render('change-password', { user: req.session.user, error: 'New passwords do not match.', success: null });
  if (new_password.length < 8)
    return res.render('change-password', { user: req.session.user, error: 'Password must be at least 8 characters.', success: null });

  db.get(`SELECT * FROM users WHERE id = ?`, [req.session.user.id], async (err, user) => {
    if (!user) return res.redirect('/auth/login');
    const match = await bcrypt.compare(current_password, user.password);
    if (!match)
      return res.render('change-password', { user: req.session.user, error: 'Current password is incorrect.', success: null });
    const hashed = await bcrypt.hash(new_password, 10);
    db.run(`UPDATE users SET password = ? WHERE id = ?`, [hashed, user.id], (err2) => {
      if (err2) return res.render('change-password', { user: req.session.user, error: 'Error updating. Try again.', success: null });
      res.render('change-password', { user: req.session.user, error: null, success: '✓ Password updated successfully!' });
    });
  });
});

module.exports = router;
