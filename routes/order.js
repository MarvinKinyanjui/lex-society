const express = require('express');
const router  = express.Router();
const db      = require('../database');

// Create orders table if it doesn't exist
db.run(`CREATE TABLE IF NOT EXISTS orders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id   INTEGER,
  product_name TEXT,
  price        INTEGER,
  quantity     INTEGER DEFAULT 1,
  size         TEXT,
  buyer_name   TEXT,
  buyer_email  TEXT,
  buyer_phone  TEXT,
  notes        TEXT,
  dept_id      INTEGER,
  status       TEXT DEFAULT 'pending',
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

// POST /orders/place
router.post('/place', (req, res) => {
  const { productId, productName, price, quantity, size, buyerName, buyerEmail, buyerPhone, notes, deptId } = req.body;

  db.run(
    `INSERT INTO orders (product_id, product_name, price, quantity, size, buyer_name, buyer_email, buyer_phone, notes, dept_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [productId, productName, price, quantity || 1, size || 'N/A', buyerName, buyerEmail, buyerPhone, notes, deptId],
    function(err) {
      if (err) {
        console.error('Order error:', err);
        return res.status(500).send('Order could not be placed. Please try again.');
      }
      // Redirect back to dept page with success message
      res.redirect(`/departments/${deptId}?ordered=1`);
    }
  );
});

module.exports = router;