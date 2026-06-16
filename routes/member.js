const express = require('express');
const router = express.Router();
const db = require('../database');
const { isAuthenticated } = require('../middleware/auth');

router.get('/dashboard', isAuthenticated, (req, res) => {
  const userId = req.session.user.id;
  db.all(
    `SELECT d.id, d.name, d.description
       FROM department_signups ds
       JOIN departments d ON ds.department_id = d.id
      WHERE ds.user_id = ?`,
    [userId],
    (err, signedDepts) => {
      db.all(`SELECT id, name, description FROM departments ORDER BY name`, (err2, allDepartments) => {
        res.render('member-dashboard', {
          user: req.session.user,
          signedDepts: signedDepts || [],
          departments: allDepartments || []
        });
      });
    }
  );
});

module.exports = router;