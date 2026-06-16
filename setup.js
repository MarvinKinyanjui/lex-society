/**
 * setup.js — Run ONCE after replacing database.js
 * Seeds all departments AND all user accounts
 * node setup.js
 */
require('dotenv').config();
const bcrypt = require('bcrypt');
const db     = require('./database');

const DEPARTMENTS = [
  'Debate and public discourse',
  'Events and Hospitality',
  'Finance and Administration',
  'Media and Podcasts',
  'Merchandise and Branding',
  'Networking and Partnerships',
  'Parliamentary and civic engagement',
  'Public Health Relations',
  'Social impact and outreach',
  'Travel hikes and Roadtrips',
];

const USERS = [
  { name: 'Marvin Kahonge',      email: 'marvinkahonge@gmail.com',    password: 'LexAdmin@2024!',   role: 'founder',          dept: null },
  { name: 'Mike Ross',           email: 'mikemisiko75@gmail.com',      password: 'LexFounder@2024!', role: 'founder',          dept: null },
  { name: 'Kimberley Tamara',    email: 'queentamara278@gmail.com',    password: 'LexExec@2024!',    role: 'exec_coordinator', dept: null },
  { name: 'Joe',                 email: 'joendolo72@gmail.com',        password: 'TravelLex#2024',   role: 'dept_head',        dept: 'Travel hikes and Roadtrips' },
  { name: 'Erwan',               email: 'markerwan2004@gmail.com',     password: 'TravelLex#2024',   role: 'dept_head',        dept: 'Travel hikes and Roadtrips' },
  { name: 'Waziri Mkurungenzi',  email: 'quincyshisala@gmail.com',     password: 'NetworkLex#2024',  role: 'dept_head',        dept: 'Networking and Partnerships' },
  { name: 'Brian Kipkurui',      email: 'briankipkurui432@gmail.com',  password: 'DebateLex#2024',   role: 'dept_head',        dept: 'Debate and public discourse' },
  { name: 'Rebecca Muhonj',      email: 'muhonjarebecca0@gmail.com',   password: 'DebateLex#2024',   role: 'dept_head',        dept: 'Debate and public discourse' },
  { name: 'Timan Mdamu',         email: 'timanmdamu@gmail.com',        password: 'ParlLex#2024',     role: 'dept_head',        dept: 'Parliamentary and civic engagement' },
  { name: 'Irene Ibrahim',       email: 'irenesuntai578@gmail.com',    password: 'ImpactLex#2024',   role: 'dept_head',        dept: 'Social impact and outreach' },
  { name: 'Kimberly Ochanda',    email: 'kimberlyochanda@gmail.com',   password: 'ImpactLex#2024',   role: 'dept_head',        dept: 'Social impact and outreach' },
  { name: 'Gloria Jeptoo',       email: 'gjeptoo70@gmail.com',         password: 'EventsLex#2024',   role: 'dept_head',        dept: 'Events and Hospitality' },
  { name: 'David Baker',         email: 'davekaris40@gmail.com',       password: 'EventsLex#2024',   role: 'dept_head',        dept: 'Events and Hospitality' },
  { name: 'Becky Gitonga',       email: 'gakiipamwel@gmail.com',       password: 'MediaLex#2024',    role: 'dept_head',        dept: 'Media and Podcasts' },
  { name: 'Reagan Adala',        email: 'dr.adala25@gmail.com',        password: 'FinanceLex#2024',  role: 'dept_head',        dept: 'Finance and Administration' },
];

async function run() {
  console.log('\n=== Lex Society Setup ===\n');

  // Wait for DB to initialise
  await new Promise(r => setTimeout(r, 1000));

  // ── Seed departments ──────────────────────────────────────────
  console.log('Seeding departments...');
  for (const name of DEPARTMENTS) {
    const exists = await new Promise(r =>
      db.get(`SELECT id FROM departments WHERE name = ?`, [name], (e, row) => r(row))
    );
    if (exists) {
      console.log(`  ⏭  Dept exists: ${name}`);
      continue;
    }
    await new Promise((res, rej) =>
      db.run(`INSERT INTO departments (name) VALUES (?)`, [name],
        err => err ? rej(err) : res())
    );
    console.log(`  ✅ Dept created: ${name}`);
  }

  // ── Seed users ────────────────────────────────────────────────
  console.log('\nSeeding users...');
  for (const u of USERS) {
    const exists = await new Promise(r =>
      db.get(`SELECT id FROM users WHERE email = ?`, [u.email], (e, row) => r(row))
    );
    if (exists) {
      console.log(`  ⏭  User exists: ${u.name} <${u.email}>`);
      continue;
    }

    const hashed = await bcrypt.hash(u.password, 10);

    // Find dept id
    let deptId = null;
    if (u.dept) {
      const d = await new Promise(r =>
        db.get(`SELECT id FROM departments WHERE name = ?`, [u.dept], (e, row) => r(row))
      );
      if (d) deptId = d.id;
    }

    const userId = await new Promise((res, rej) =>
      db.run(
        `INSERT INTO users (name, email, password, institution, role, department_id) VALUES (?,?,?,?,?,?)`,
        [u.name, u.email, hashed, 'Lex Society', u.role, deptId],
        function(err) { err ? rej(err) : res(this.lastID); }
      )
    );

    // Set dept head
    if (u.role === 'dept_head' && deptId) {
      await new Promise(r =>
        db.run(`UPDATE departments SET head_user_id = ? WHERE id = ? AND (head_user_id IS NULL OR head_user_id = 0)`,
          [userId, deptId], r)
      );
    }

    console.log(`  ✅ User created: ${u.name} [${u.role}] pwd: ${u.password}`);
  }

  console.log('\n✨ Setup complete! Run: npm start\n');
  process.exit(0);
}

run().catch(err => { console.error(err); process.exit(1); });
