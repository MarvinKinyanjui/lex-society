const express = require('express');
const router  = express.Router();
const db      = require('../database');
const { isAuthenticated } = require('../middleware/auth');
const { isFounderOrExec, isSuperAdmin } = require('../middleware/roleCheck');
const { logAction } = require('../middleware/audit');

// ── Dept head panel ───────────────────────────────────────────────────────────
router.get('/dept-head', isAuthenticated, (req, res) => {
  const user = req.session.user;
  if (!['dept_head','founder','exec_coordinator'].includes(user.role)) return res.status(403).send('Access denied');

  db.get(`SELECT * FROM departments WHERE head_user_id = ?`, [user.id], (err, dept) => {
    if (!dept) {
      return res.render('admin/dept-head', {
        user, dept: null, events: [], signups: [],
        viewCount: 0, liveViews: 0,
        canViewEngagement: isSuperAdmin(user),
        isMerchDept: false, merchandise: [], orderStats: [],
        departments: []
      });
    }

    const canViewEngagement = isSuperAdmin(user) || user.id === dept.head_user_id;
    const isMerchDept = dept.name.toLowerCase().includes('merch');

    db.get(`SELECT COUNT(*) AS cnt FROM page_views WHERE department_id = ?`, [dept.id], (err, viewRow) => {
      const liveViews = viewRow ? viewRow.cnt : 0;

      db.all(`SELECT * FROM events WHERE department_id = ? ORDER BY event_date DESC`, [dept.id], (err, events) => {
        db.all(
          `SELECT u.name, u.email, u.institution FROM department_signups ds JOIN users u ON ds.user_id = u.id WHERE ds.department_id = ?`,
          [dept.id],
          (err, signups) => {

            // If merch dept — load products + order stats
            if (isMerchDept) {
              db.all(`SELECT * FROM merchandise ORDER BY category, name`, (err, merchandise) => {
                // Order stats per product
                db.all(`
                  SELECT
                    o.product_name,
                    o.product_id,
                    COUNT(*)                      AS order_count,
                    SUM(o.quantity)               AS total_qty,
                    SUM(o.price * o.quantity)     AS total_revenue,
                    MAX(o.created_at)             AS last_ordered,
                    GROUP_CONCAT(DISTINCT o.size) AS sizes_ordered
                  FROM orders o
                  GROUP BY o.product_name
                  ORDER BY total_qty DESC
                `, (err, orderStats) => {
                  // Category breakdown
                  db.all(`
                    SELECT category,
                           COUNT(*) AS product_count,
                           SUM(o2.quantity) AS units_sold,
                           SUM(o2.price * o2.quantity) AS revenue
                    FROM merchandise m
                    LEFT JOIN orders o2 ON o2.product_name = m.name
                    GROUP BY category
                  `, (err, categoryStats) => {
                    res.render('admin/dept-head', {
                      user, dept, events, signups,
                      viewCount: dept.view_count || 0, liveViews,
                      canViewEngagement, isMerchDept,
                      merchandise: merchandise || [],
                      orderStats:  orderStats  || [],
                      categoryStats: categoryStats || [],
                      departments: []
                    });
                  });
                });
              });
            } else {
              res.render('admin/dept-head', {
                user, dept, events, signups,
                viewCount: dept.view_count || 0, liveViews,
                canViewEngagement, isMerchDept: false,
                merchandise: [], orderStats: [], categoryStats: [],
                departments: []
              });
            }
          }
        );
      });
    });
  });
});

// ── Update description ────────────────────────────────────────────────────────
router.post('/dept-head/update-description', isAuthenticated, (req, res) => {
  const user = req.session.user;
  const { description } = req.body;
  db.get(`SELECT id, name FROM departments WHERE head_user_id = ?`, [user.id], (err, dept) => {
    if (!dept) return res.status(403).send('No department assigned');
    db.run(`UPDATE departments SET description = ? WHERE id = ?`, [description, dept.id], () => {
      logAction(req, 'UPDATE_DESCRIPTION', 'department', dept.id, `Updated description for "${dept.name}"`);
      res.redirect('/admin/dept-head');
    });
  });
});

// ── Add event ─────────────────────────────────────────────────────────────────
router.post('/dept-head/add-event', isAuthenticated, (req, res) => {
  const user = req.session.user;
  const { title, event_date, description } = req.body;
  db.get(`SELECT id, name FROM departments WHERE head_user_id = ?`, [user.id], (err, dept) => {
    if (!dept) return res.status(403).send('No department assigned');
    db.run(
      `INSERT INTO events (department_id, title, event_date, description) VALUES (?,?,?,?)`,
      [dept.id, title, event_date, description],
      function(err) {
        logAction(req, 'ADD_EVENT', 'event', this.lastID, `Added event "${title}" on ${event_date} for "${dept.name}"`);
        res.redirect('/admin/dept-head');
      }
    );
  });
});

// ── Delete event ──────────────────────────────────────────────────────────────
router.post('/dept-head/delete-event', isAuthenticated, (req, res) => {
  const { event_id } = req.body;
  db.get(`SELECT * FROM events WHERE id = ?`, [event_id], (err, ev) => {
    if (!ev) return res.redirect('/admin/dept-head');
    db.run(`DELETE FROM events WHERE id = ?`, [event_id], () => {
      logAction(req, 'DELETE_EVENT', 'event', event_id, `Deleted event "${ev.title}"`);
      res.redirect('/admin/dept-head');
    });
  });
});

// ── Founder / exec panel ─────────────────────────────────────────────────────
router.get('/founder', isAuthenticated, isFounderOrExec, (req, res) => {

  const safe = (fn) => new Promise(resolve => {
    try { fn(resolve); } catch(e) { resolve([]); }
  });

  // Departments — avoid page_views subquery if table might not exist
  safe(resolve =>
    db.all(`
      SELECT d.*,
             u.name  AS head_name,
             u.email AS head_email,
             u.last_login AS head_last_login,
             (SELECT COUNT(*) FROM department_signups WHERE department_id = d.id) AS member_count,
             0 AS live_views
      FROM departments d
      LEFT JOIN users u ON d.head_user_id = u.id
      ORDER BY d.name
    `, (err, rows) => resolve(rows || []))
  ).then(departments => {

    // Now try live_views separately — if table missing, just use 0
    db.all(`SELECT department_id, COUNT(*) AS cnt FROM page_views GROUP BY department_id`,
      (err, viewRows) => {
        if (!err && viewRows) {
          viewRows.forEach(v => {
            const d = departments.find(d => d.id === v.department_id);
            if (d) d.live_views = v.cnt;
          });
        }

        db.all(`SELECT id, name, email, role, department_id, last_login FROM users ORDER BY role, name`,
          (err, users) => {

          db.all(`SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 200`,
            (err, auditLogs) => {

            db.all(`SELECT o.*, d.name AS dept_name FROM orders o LEFT JOIN departments d ON o.dept_id = d.id ORDER BY o.created_at DESC LIMIT 50`,
              (err, orders) => {

              db.all(`SELECT u.id, u.name, u.email, u.role, u.last_login, d.name AS dept_name
                      FROM users u LEFT JOIN departments d ON u.department_id = d.id
                      WHERE u.role = 'dept_head' ORDER BY u.last_login DESC`,
                (err, deptHeads) => {

                // Recently joined members (last 30), with the departments they signed up for
                db.all(`
                  SELECT u.id, u.name, u.email, u.institution, u.created_at, u.role
                  FROM users u
                  WHERE u.role = 'member'
                  ORDER BY u.created_at DESC
                  LIMIT 30
                `, (err, newMembers) => {

                  db.all(`
                    SELECT ds.user_id, d.name AS dept_name, d.id AS dept_id
                    FROM department_signups ds
                    JOIN departments d ON ds.department_id = d.id
                  `, (err, allSignups) => {

                    const signupsByUser = {};
                    (allSignups || []).forEach(s => {
                      if (!signupsByUser[s.user_id]) signupsByUser[s.user_id] = [];
                      signupsByUser[s.user_id].push(s.dept_name);
                    });

                    (newMembers || []).forEach(m => {
                      m.departments = signupsByUser[m.id] || [];
                    });

                    res.render('admin/founder', {
                      user:        req.session.user,
                      departments: departments || [],
                      users:       users       || [],
                      auditLogs:   auditLogs   || [],
                      orders:      orders      || [],
                      deptHeads:   deptHeads   || [],
                      newMembers:  newMembers  || [],
                    });
                  });
                });
              });
            });
          });
        });
      });
  });
});

// ── Assign dept head ──────────────────────────────────────────────────────────
router.post('/founder/assign-head', isAuthenticated, isFounderOrExec, (req, res) => {
  const { user_id, department_id } = req.body;
  db.get(`SELECT name FROM users WHERE id = ?`, [user_id], (err, u) => {
    db.get(`SELECT name FROM departments WHERE id = ?`, [department_id], (err, d) => {
      db.run(`UPDATE users SET role = 'dept_head', department_id = ? WHERE id = ?`, [department_id, user_id]);
      db.run(`UPDATE departments SET head_user_id = ? WHERE id = ?`, [user_id, department_id], () => {
        logAction(req, 'ASSIGN_DEPT_HEAD', 'department', department_id,
          `Assigned ${u ? u.name : user_id} as head of "${d ? d.name : department_id}"`);
        res.redirect('/admin/founder');
      });
    });
  });
});

// ── Remove dept head ──────────────────────────────────────────────────────────
router.post('/founder/remove-head', isAuthenticated, isFounderOrExec, (req, res) => {
  const { user_id, department_id } = req.body;
  db.get(`SELECT name FROM users WHERE id = ?`, [user_id], (err, u) => {
    db.run(`UPDATE users SET role = 'member', department_id = NULL WHERE id = ?`, [user_id]);
    db.run(`UPDATE departments SET head_user_id = NULL WHERE id = ? AND head_user_id = ?`, [department_id, user_id], () => {
      logAction(req, 'REMOVE_DEPT_HEAD', 'department', department_id,
        `Removed ${u ? u.name : user_id} as department head`);
      res.redirect('/admin/founder');
    });
  });
});

// ── Edit department ───────────────────────────────────────────────────────────
router.post('/founder/edit-department', isAuthenticated, isFounderOrExec, (req, res) => {
  const { dept_id, name, description, contact_email } = req.body;
  db.run(
    `UPDATE departments SET name = ?, description = ?, contact_email = ? WHERE id = ?`,
    [name, description, contact_email, dept_id],
    () => {
      logAction(req, 'EDIT_DEPARTMENT', 'department', dept_id, `Edited department "${name}"`);
      res.redirect('/admin/founder');
    }
  );
});

// ── Delete user ───────────────────────────────────────────────────────────────
router.post('/founder/delete-user', isAuthenticated, isFounderOrExec, (req, res) => {
  const { user_id } = req.body;
  db.get(`SELECT name, email FROM users WHERE id = ?`, [user_id], (err, u) => {
    if (!u) return res.redirect('/admin/founder');
    db.run(`DELETE FROM users WHERE id = ?`, [user_id], () => {
      logAction(req, 'DELETE_USER', 'user', user_id, `Deleted user ${u.name} <${u.email}>`);
      res.redirect('/admin/founder');
    });
  });
});

// ── Update order status ───────────────────────────────────────────────────────
router.post('/founder/update-order-status', isAuthenticated, isFounderOrExec, (req, res) => {
  const { order_id, status } = req.body;
  db.run(`UPDATE orders SET status = ? WHERE id = ?`, [status, order_id], () => {
    logAction(req, 'UPDATE_ORDER_STATUS', 'order', order_id, `Set order #${order_id} status to "${status}"`);
    res.redirect('/admin/founder');
  });
});


// ── Live views JSON endpoint (polled every 30s) ───────────────────────────────
router.get('/founder/live-views', isAuthenticated, isFounderOrExec, (req, res) => {
  db.all(`SELECT department_id AS id, COUNT(*) AS views FROM page_views GROUP BY department_id`, (err, rows) => {
    res.json(rows || []);
  });
});

module.exports = router;