const sqlite3 = require('sqlite3').verbose();
const path    = require('path');

// On Render (or any host with a persistent disk), set DB_PATH to the
// mounted disk directory, e.g. DB_PATH=/data
// Locally, this defaults to the project folder so nothing changes for dev.
const dbDir = process.env.DB_PATH || __dirname;
const db = new sqlite3.Database(path.join(dbDir, 'database.sqlite'), (err) => {
  if (err) console.error('DB connection error:', err.message);
  else console.log('Connected to SQLite database.');
});

// Create all tables on startup — safe with IF NOT EXISTS
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS departments (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL,
    description  TEXT,
    contact_email TEXT,
    head_user_id INTEGER,
    view_count   INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    UNIQUE NOT NULL,
    password      TEXT    NOT NULL,
    institution   TEXT,
    role          TEXT    DEFAULT 'member',
    department_id INTEGER,
    last_login    DATETIME,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS events (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    department_id INTEGER NOT NULL,
    title         TEXT    NOT NULL,
    event_date    TEXT,
    description   TEXT,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS department_signups (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL,
    department_id INTEGER NOT NULL,
    UNIQUE(user_id, department_id)
  )`);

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
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS page_views (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    department_id INTEGER NOT NULL,
    visitor_ip    TEXT,
    user_id       INTEGER,
    viewed_at     DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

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
    status       TEXT    DEFAULT 'pending',
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS articles (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    title       TEXT    NOT NULL,
    body        TEXT    NOT NULL,
    cover_emoji TEXT    DEFAULT '📰',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS article_likes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER NOT NULL,
    user_id    INTEGER NOT NULL,
    UNIQUE(article_id, user_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS article_comments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER NOT NULL,
    user_id    INTEGER NOT NULL,
    body       TEXT    NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS merchandise (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL,
    category     TEXT    NOT NULL,
    price        INTEGER NOT NULL,
    image        TEXT    DEFAULT 'logo.jpeg',
    description  TEXT,
    in_stock     INTEGER DEFAULT 1,
    created_by   INTEGER,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, err => { if (err) console.error('merchandise table error:', err.message); });

  // Add last_login column to existing databases that don't have it yet
  db.run(`ALTER TABLE users ADD COLUMN last_login DATETIME`, err => {
    // Ignore error — means column already exists
  });

  console.log('Database tables initialised.');
});

module.exports = db;
