// ─────────────────────────────────────────────────────────────────────────
// database.js — Postgres-backed, with a thin shim exposing the same
// db.run / db.get / db.all / db.serialize callback API as sqlite3, so every
// route file in this project (written against sqlite3's API) keeps working
// unmodified.
//
// Requires DATABASE_URL to be set (Render Postgres provides this
// automatically when you attach a Postgres instance to this web service).
// ─────────────────────────────────────────────────────────────────────────
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  console.error(
    'DATABASE_URL is not set. Attach a Postgres database in Render and ' +
    'add its Internal Database URL as the DATABASE_URL environment variable.'
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Render's managed Postgres requires SSL; this setting works for both
  // Render's own Postgres and most external Postgres providers.
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('localhost')
    ? false
    : { rejectUnauthorized: false }
});

pool.on('error', (err) => console.error('Postgres pool error:', err.message));

/**
 * Translate a sqlite3-style query (using "?" placeholders and SQLite-only
 * syntax) into Postgres-compatible SQL (using "$1, $2..." placeholders).
 */
function toPgQuery(sql) {
  let i = 0;
  let pgSql = sql.replace(/\?/g, () => `$${++i}`);

  // SQLite autoincrement primary key -> Postgres identity column
  pgSql = pgSql.replace(/INTEGER\s+PRIMARY\s+KEY\s+AUTOINCREMENT/gi, 'SERIAL PRIMARY KEY');

  // SQLite's flexible DATETIME type -> Postgres TIMESTAMP
  pgSql = pgSql.replace(/\bDATETIME\b/gi, 'TIMESTAMP');

  // INSERT OR IGNORE -> INSERT ... ON CONFLICT DO NOTHING
  // (works because every current usage targets a column with a UNIQUE constraint)
  if (/INSERT\s+OR\s+IGNORE/i.test(pgSql)) {
    pgSql = pgSql.replace(/INSERT\s+OR\s+IGNORE/i, 'INSERT');
    pgSql = pgSql.trim().replace(/;?\s*$/, ' ON CONFLICT DO NOTHING');
  }

  // sqlite3 auto-populates `this.lastID` after any INSERT. Postgres has no
  // equivalent unless the query explicitly asks for it via RETURNING — so
  // append "RETURNING id" to every plain INSERT that doesn't already have
  // one, letting the run() wrapper below populate `this.lastID` the same
  // way every existing route file (auth.js, merch.js, articles.js, admin.js,
  // setup.js, seed_users.js) already expects.
  if (/^\s*INSERT\s+INTO/i.test(pgSql) && !/RETURNING/i.test(pgSql)) {
    pgSql = pgSql.trim().replace(/;?\s*$/, ' RETURNING id');
  }

  return pgSql;
}

/**
 * Run any query, normalizing pg's promise-based API into a Node-style
 * callback so existing call sites (db.run(sql, params, cb)) keep working.
 */
function execute(sql, params, callback) {
  if (typeof params === 'function') { callback = params; params = []; }
  callback = callback || function () {};

  const pgSql = toPgQuery(sql);

  pool.query(pgSql, params)
    .then((result) => callback(null, result))
    .catch((err) => {
      // Treat "column already exists" (from repeatable ALTER TABLE ADD COLUMN
      // migrations) the same way sqlite3 silently ignored it.
      if (err.code === '42701') return callback(null, null);
      callback(err);
    });
}

const db = {
  run(sql, params, callback) {
    execute(sql, params, function (err, result) {
      if (typeof callback !== 'function') return;
      // Mimic sqlite3's `this.lastID` / `this.changes` via a bound context.
      const ctx = {
        lastID: result && result.rows && result.rows[0] ? result.rows[0].id : undefined,
        changes: result ? result.rowCount : 0
      };
      callback.call(ctx, err);
    });
    return this;
  },

  get(sql, params, callback) {
    execute(sql, params, (err, result) => {
      if (typeof callback !== 'function') return;
      if (err) return callback(err);
      callback(null, result.rows[0]);
    });
    return this;
  },

  all(sql, params, callback) {
    execute(sql, params, (err, result) => {
      if (typeof callback !== 'function') return;
      if (err) return callback(err);
      callback(null, result.rows);
    });
    return this;
  },

  // sqlite3's serialize() just guarantees ordering on a single connection.
  // With pg's Pool, statements issued back-to-back via .run() are not
  // guaranteed to run in order across different connections, so we run the
  // callback's db.run calls sequentially using a queue, then resolve.
  serialize(callback) {
    // Wrap run() temporarily to chain calls sequentially within this block.
    const queue = [];
    const originalRun = db.run.bind(db);
    db.run = function (sql, params, cb) {
      queue.push({ sql, params, cb });
      return db;
    };

    callback();

    db.run = originalRun;

    (async () => {
      for (const { sql, params, cb } of queue) {
        await new Promise((resolve) => {
          originalRun(sql, params, function (err) {
            if (typeof cb === 'function') cb.call(this, err);
            resolve();
          });
        });
      }
    })().catch((err) => console.error('serialize() error:', err.message));
  }
};

// ── Create all tables on startup — safe with IF NOT EXISTS ────────────────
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

  console.log('Database tables initialised (Postgres).');
});

module.exports = db;