const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const db       = require('../database');
const { isAuthenticated } = require('../middleware/auth');
const { logAction }       = require('../middleware/audit');

// ── Only merch dept head OR super admins can manage merch ─────────────────────
const MERCH_DEPT_NAME = 'merchandise';

// Super admin emails that always get merch access
const SUPER_EMAILS = [
  'mikemisiko75@gmail.com',
  'marvinkahonge@gmail.com',
  'queentamara278@gmail.com',
];

function isMerchAdmin(req, res, next) {
  const user = req.session.user;
  if (!user) return res.redirect('/auth/login');

  // Super admins and founders always have access
  if (['founder', 'exec_coordinator'].includes(user.role)) return next();
  if (SUPER_EMAILS.includes(user.email)) return next();

  // Dept heads assigned to merch department
  if (user.role === 'dept_head') {
    db.get(
      `SELECT d.name FROM departments d WHERE d.head_user_id = ? AND LOWER(d.name) LIKE ?`,
      [user.id, '%merch%'],
      (err, dept) => {
        if (dept) return next();
        return res.status(403).send('Access denied: Merchandise department head only.');
      }
    );
  } else {
    return res.status(403).send('Access denied.');
  }
}

// ── Multer config: save to persistent disk in production, public/Images locally ──
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    const dir = process.env.DB_PATH
      ? path.join(process.env.DB_PATH, 'uploads')
      : path.join(__dirname, '..', 'public', 'Images');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function(req, file, cb) {
    const ext  = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext)
                   .replace(/[^a-z0-9]/gi, '_')
                   .toLowerCase();
    const name = `merch_${Date.now()}_${base}${ext}`;
    cb(null, name);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  cb(null, allowed.includes(ext));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 }  // 5MB each, max 10
});

// Accept up to 10 images with field name 'images'
const uploadImages = upload.array('images', 10);

// ── GET /merch/manage — merch admin panel ─────────────────────────────────────
router.get('/manage', isAuthenticated, isMerchAdmin, (req, res) => {
  db.all(`SELECT * FROM merchandise ORDER BY category, name`, (err, items) => {
    res.render('merch/manage', {
      user:  req.session.user,
      items: items || [],
      departments: [],
      success: req.query.success || null,
      error:   req.query.error   || null,
    });
  });
});

// ── POST /merch/add — add new product ─────────────────────────────────────────
router.post('/add', isAuthenticated, isMerchAdmin, uploadImages, (req, res) => {
  const { name, category, price, description, in_stock } = req.body;
  if (!name || !category || !price) {
    return res.redirect('/merch/manage?error=Name, category and price are required.');
  }
  const image = (req.files && req.files.length > 0) ? req.files[0].filename : 'logo.jpeg';
  db.run(
    `INSERT INTO merchandise (name, category, price, image, description, in_stock, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [name, category, parseInt(price), image, description || '', in_stock ? 1 : 0, req.session.user.id],
    function(err) {
      if (err) return res.redirect('/merch/manage?error=Could not add product.');
      logAction(req, 'ADD_MERCHANDISE', 'merchandise', this.lastID, `Added "${name}" at KES ${price}`);
      res.redirect('/merch/manage?success=Product added successfully.');
    }
  );
});

// ── POST /merch/edit/:id — edit product ───────────────────────────────────────
router.post('/edit/:id', isAuthenticated, isMerchAdmin, uploadImages, (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!id || id === 0) return res.redirect('/merch/manage');
  const { name, category, price, description, in_stock } = req.body;

  db.get(`SELECT * FROM merchandise WHERE id = ?`, [id], (err, item) => {
    if (!item) return res.redirect('/merch/manage?error=Product not found.');

    // Use new image if uploaded, else keep existing
    const image = (req.files && req.files.length > 0) ? req.files[0].filename : item.image;

    db.run(
      `UPDATE merchandise SET name=?, category=?, price=?, image=?, description=?, in_stock=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [name, category, parseInt(price), image, description || '', in_stock ? 1 : 0, id],
      err => {
        if (err) return res.redirect('/merch/manage?error=Could not update product.');
        logAction(req, 'EDIT_MERCHANDISE', 'merchandise', id, `Edited "${name}" price to KES ${price}`);
        res.redirect('/merch/manage?success=Product updated.');
      }
    );
  });
});

// ── POST /merch/delete/:id — delete product ───────────────────────────────────
router.post('/delete/:id', isAuthenticated, isMerchAdmin, (req, res) => {
  const id = req.params.id;
  db.get(`SELECT name, image FROM merchandise WHERE id = ?`, [id], (err, item) => {
    if (!item) return res.redirect('/merch/manage?error=Product not found.');
    db.run(`DELETE FROM merchandise WHERE id = ?`, [id], () => {
      logAction(req, 'DELETE_MERCHANDISE', 'merchandise', id, `Deleted "${item.name}"`);
      res.redirect('/merch/manage?success=Product deleted.');
    });
  });
});

// ── GET /merch/api — JSON list for dept page ──────────────────────────────────
router.get('/api', (req, res) => {
  db.all(`SELECT * FROM merchandise WHERE in_stock = 1 ORDER BY category, name`, (err, items) => {
    res.json(items || []);
  });
});

module.exports = router;
