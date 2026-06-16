require('dotenv').config();
const db = require('./database');

db.serialize(() => {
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
  )`, err => {
    if (err) console.log('merchandise table:', err.message);
    else console.log('merchandise table ready');
  });
  setTimeout(() => { console.log('Done.'); process.exit(0); }, 500);
});
