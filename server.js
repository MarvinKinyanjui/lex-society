require('dotenv').config();
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

// Trust the reverse proxy used by most hosting platforms (Render, Railway,
// Heroku, Fly.io, Nginx, etc.) so secure cookies and req.ip work correctly.
app.set('trust proxy', 1);

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// NOTE: uploaded merch images are still written to public/Images on local
// disk (see routes/merch.js). On Render's free tier (no persistent disk),
// newly uploaded images will be lost on redeploy/restart — only the
// database itself (now Postgres) survives. To fully fix image persistence,
// move uploads to an object store (e.g. Cloudinary, S3, Render Disks on a
// paid plan) — ask if you'd like that wired up.

app.use(session({
  store: new pgSession({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: true
  }),
  secret: process.env.SESSION_SECRET || 'lex-society-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    // Cookies are only sent over HTTPS in production. Set COOKIE_SECURE=true
    // once the site is served over HTTPS (most PaaS platforms provide this
    // automatically via their load balancer).
    secure: process.env.COOKIE_SECURE === 'true' || isProduction,
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
  }
}));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Resolve a stored "image" value to a usable <img src>.
// Older/seeded products store a bare filename (e.g. "logo.jpeg") served from
// public/Images. Newly uploaded merch images (via Cloudinary) store a full
// "https://res.cloudinary.com/..." URL already — pass those through as-is.
app.locals.imgUrl = function (image) {
  if (!image) return '/Images/logo.jpeg';
  if (/^https?:\/\//i.test(image)) return image;
  return '/Images/' + image;
};

// Make departments available to all views
app.use((req, res, next) => {
    db.all("SELECT id, name FROM departments", (err, departments) => {
        res.locals.departments = departments || [];
        next();
    });
});

// Routes
app.use('/', require('./routes/index'));
app.use('/auth', require('./routes/auth'));
app.use('/departments', require('./routes/departments'));
app.use('/member', require('./routes/member'));
app.use('/admin', require('./routes/admin'));
app.use('/articles', require('./routes/articles'));
app.use('/order', require('./routes/order'));
app.use('/merch', require('./routes/merch'));

// ── 404 — no route matched ────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render('404', { user: req.session.user || null });
});

// ── 500 — error handler (must have 4 args to be recognised by Express) ─────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).render('500', {
    user: req.session.user || null,
    error: isProduction ? null : err
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Lex Society running on http://localhost:${PORT} [${NODE_ENV}]`);
});

// ── Safety nets ──────────────────────────────────────────────────────────────
// Prevent a single unexpected error (e.g. a typo'd function call inside an
// async DB callback) from crashing the entire server and taking the site down.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});