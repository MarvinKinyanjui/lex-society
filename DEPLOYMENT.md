# Deploying Lex Society

This is a server-rendered Node.js / Express app (EJS templates) backed by
SQLite. It's a single deployable unit — no separate frontend build step.

## 1. Set up environment variables

Copy `.env.example` to `.env` and fill in real values:

```bash
cp .env.example .env
```

Generate a strong session secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output into `SESSION_SECRET` in `.env`.

Set `NODE_ENV=production` and `COOKIE_SECURE=true` once the site is served
over HTTPS (most hosting platforms provide HTTPS automatically).

## 2. Install dependencies

```bash
npm install
```

`bcrypt` and `sqlite3` are native modules — if `npm install` fails to build
them, make sure build tools are available (`python3`, `make`, `g++`/`gcc`).
On Debian/Ubuntu: `apt-get install -y build-essential python3`.

## 3. Run locally

```bash
npm start
```

Visit `http://localhost:3000`. Check `http://localhost:3000/healthz` —
it should return `{"status":"ok"}`.

## 4. Deploy

### Option A — PaaS (Render, Railway, Heroku, etc.)

These platforms detect `Procfile` and `package.json` automatically:

1. Push this repo to GitHub/GitLab and connect it to the platform.
2. Set the environment variables from `.env.example` in the platform's
   dashboard (never commit `.env`).
3. The platform sets `PORT` automatically — the app already reads
   `process.env.PORT`.
4. **Persistent storage**: SQLite files (`database.sqlite`,
   `sessions.sqlite`) and uploaded images (`public/Images/`) are written to
   disk. Many PaaS platforms use ephemeral filesystems — attach a persistent
   disk/volume if your platform offers one, or migrate to a hosted database
   (e.g. Postgres) for production durability.

### Option B — Docker (VPS, Fly.io, etc.)

```bash
docker build -t lex-society .
docker run -p 3000:3000 \
  --env-file .env \
  -v $(pwd)/data:/app/data \
  lex-society
```

Mount a volume so SQLite databases and uploaded images survive container
restarts.

### Option C — Plain VPS (no Docker)

```bash
git clone <your-repo>
cd lex-society
npm install --omit=dev
cp .env.example .env   # then edit with production values
npm start
```

Use a process manager (e.g. `pm2` or a systemd service) to keep the app
running and restart it on crash/reboot:

```bash
npm install -g pm2
pm2 start server.js --name lex-society
pm2 save
pm2 startup
```

Put a reverse proxy (Nginx/Caddy) in front for HTTPS termination, then set
`COOKIE_SECURE=true`.

## 5. Reverse proxy notes

`app.set('trust proxy', 1)` is already configured, so `req.ip` and secure
cookies work correctly behind Nginx, Render's/Railway's/Heroku's load
balancers, Cloudflare, etc.

## 6. First-time data setup

If the database is empty on first boot, run the seed scripts:

```bash
node setup.js
node seed_users.js
node seed_merch.js
```

(Skip any of these if you already have data, or if they're not needed for
your deployment.)
