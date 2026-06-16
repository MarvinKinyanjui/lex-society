const express = require('express');
const router  = express.Router();
const db      = require('../database');
const { isAuthenticated } = require('../middleware/auth');

// ── Create tables ────────────────────────────────────────────────────────────
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS articles (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    title       TEXT    NOT NULL,
    body        TEXT    NOT NULL,
    cover_emoji TEXT    DEFAULT '📰',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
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
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (article_id) REFERENCES articles(id),
    FOREIGN KEY (user_id)    REFERENCES users(id)
  )`);
});

// ── GET /articles — list all ─────────────────────────────────────────────────
router.get('/', (req, res) => {
  const userId = req.session.user ? req.session.user.id : null;
  db.all(`
    SELECT a.*, u.name AS author_name, u.role AS author_role,
           (SELECT COUNT(*) FROM article_likes    WHERE article_id = a.id) AS like_count,
           (SELECT COUNT(*) FROM article_comments WHERE article_id = a.id) AS comment_count
           ${userId ? `, (SELECT COUNT(*) FROM article_likes WHERE article_id = a.id AND user_id = ${userId}) AS user_liked` : ', 0 AS user_liked'}
    FROM articles a
    JOIN users u ON a.user_id = u.id
    ORDER BY a.created_at DESC
  `, (err, articles) => {
    if (err) { console.error(err); articles = []; }
    res.render('articles/index', { user: req.session.user || null, articles, departments: [] });
  });
});

// ── GET /articles/new — write form ───────────────────────────────────────────
router.get('/new', isAuthenticated, (req, res) => {
  res.render('articles/new', { user: req.session.user, error: null, departments: [] });
});

// ── POST /articles — create ──────────────────────────────────────────────────
router.post('/', isAuthenticated, (req, res) => {
  const { title, body, cover_emoji } = req.body;
  if (!title || !body) {
    return res.render('articles/new', { user: req.session.user, error: 'Title and body are required.', departments: [] });
  }
  const emoji = cover_emoji || '📰';
  db.run(
    `INSERT INTO articles (user_id, title, body, cover_emoji) VALUES (?, ?, ?, ?)`,
    [req.session.user.id, title.trim(), body.trim(), emoji],
    function(err) {
      if (err) { console.error(err); return res.redirect('/articles'); }
      res.redirect('/articles/' + this.lastID);
    }
  );
});

// ── GET /articles/:id — single article ──────────────────────────────────────
router.get('/:id', (req, res) => {
  const aId    = req.params.id;
  const userId = req.session.user ? req.session.user.id : null;

  db.get(`
    SELECT a.*, u.name AS author_name, u.role AS author_role,
           (SELECT COUNT(*) FROM article_likes WHERE article_id = a.id) AS like_count
           ${userId ? `, (SELECT COUNT(*) FROM article_likes WHERE article_id = a.id AND user_id = ${userId}) AS user_liked` : ', 0 AS user_liked'}
    FROM articles a JOIN users u ON a.user_id = u.id
    WHERE a.id = ?
  `, [aId], (err, article) => {
    if (err || !article) return res.status(404).send('Article not found');

    db.all(`
      SELECT c.*, u.name AS commenter_name, u.role AS commenter_role
      FROM article_comments c JOIN users u ON c.user_id = u.id
      WHERE c.article_id = ? ORDER BY c.created_at ASC
    `, [aId], (err2, comments) => {
      res.render('articles/show', {
        user: req.session.user || null,
        article,
        comments: comments || [],
        departments: []
      });
    });
  });
});

// ── POST /articles/:id/like — toggle like ────────────────────────────────────
router.post('/:id/like', isAuthenticated, (req, res) => {
  const aId = req.params.id;
  const uid = req.session.user.id;
  db.get(`SELECT id FROM article_likes WHERE article_id=? AND user_id=?`, [aId, uid], (err, row) => {
    if (row) {
      db.run(`DELETE FROM article_likes WHERE article_id=? AND user_id=?`, [aId, uid], () => {
        res.redirect('/articles/' + aId);
      });
    } else {
      db.run(`INSERT INTO article_likes (article_id, user_id) VALUES (?,?)`, [aId, uid], () => {
        res.redirect('/articles/' + aId);
      });
    }
  });
});

// ── POST /articles/:id/comments — add comment ────────────────────────────────
router.post('/:id/comments', isAuthenticated, (req, res) => {
  const aId = req.params.id;
  const { body } = req.body;
  if (!body || !body.trim()) return res.redirect('/articles/' + aId);
  db.run(
    `INSERT INTO article_comments (article_id, user_id, body) VALUES (?,?,?)`,
    [aId, req.session.user.id, body.trim()],
    () => res.redirect('/articles/' + aId)
  );
});

// ── DELETE /articles/:id — delete own article ────────────────────────────────
router.post('/:id/delete', isAuthenticated, (req, res) => {
  const aId = req.params.id;
  const uid = req.session.user.id;
  db.get(`SELECT user_id FROM articles WHERE id=?`, [aId], (err, row) => {
    if (!row || (row.user_id !== uid && req.session.user.role !== 'founder' && req.session.user.role !== 'exec_coordinator')) {
      return res.status(403).send('Not allowed');
    }
    db.run(`DELETE FROM article_likes    WHERE article_id=?`, [aId]);
    db.run(`DELETE FROM article_comments WHERE article_id=?`, [aId]);
    db.run(`DELETE FROM articles         WHERE id=?`,         [aId], () => res.redirect('/articles'));
  });
});

module.exports = router;
