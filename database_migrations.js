require('dotenv').config();
const db = require('./database');

db.serialize(() => {
  db.run(`ALTER TABLE users ADD COLUMN last_login DATETIME`, err => {
    if (err) console.log('last_login:', err.message);
    else console.log('last_login column added');
  });

  db.run(`CREATE TABLE IF NOT EXISTS audit_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    user_name   TEXT    NOT NULL,
    user_email  TEXT    NOT NULL,
    user_role   TEXT    NOT NULL,
    action      TEXT    NOT NULL,
    entity_type TEXT,
    entity_id   INTEGER,
    detail      TEXT,
    ip_address  TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, err => { if (!err) console.log('audit_log ready'); else console.log('audit_log:', err.message); });

  db.run(`CREATE TABLE IF NOT EXISTS page_views (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    department_id INTEGER NOT NULL,
    visitor_ip    TEXT,
    user_id       INTEGER,
    viewed_at     DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, err => { if (!err) console.log('page_views ready'); else console.log('page_views:', err.message); });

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
  )`, err => { if (!err) console.log('orders ready'); else console.log('orders:', err.message); });

  setTimeout(() => { console.log('All migrations complete.'); process.exit(0); }, 800);
});