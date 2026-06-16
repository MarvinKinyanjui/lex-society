/**
 * seed_users.js
 * Run ONCE with:  node seed_users.js
 * Creates founder, exec coordinator, super-admin, and all department head accounts.
 * Each dept head gets a temporary password they can change after first login.
 */

require('dotenv').config();
const bcrypt  = require('bcrypt');
const db      = require('./database');

const SALT_ROUNDS = 10;

const users = [
  // ── Super admins ─────────────────────────────────────────────
  {
    name:        'Marvin Kahonge',
    email:       'marvinkahonge@gmail.com',
    password:    'LexAdmin@2024!',
    role:        'founder',           // full access
    institution: 'Lex Society',
  },
  {
    name:        'Mike Ross',
    email:       'mikemisiko75@gmail.com',
    password:    'LexFounder@2024!',
    role:        'founder',
    institution: 'Lex Society',
  },
  {
    name:        'Kimberley Tamara',
    email:       'queentamara278@gmail.com',
    password:    'LexExec@2024!',
    role:        'exec_coordinator',
    institution: 'Lex Society',
  },

  // ── Department heads ─────────────────────────────────────────
  {
    name:        'Joe',
    email:       'joendolo72@gmail.com',
    password:    'TravelLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Travel hikes and Roadtrips',
  },
  {
    name:        'Erwan',
    email:       'markerwan2004@gmail.com',
    password:    'TravelLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Travel hikes and Roadtrips',
  },
  {
    name:        'Waziri Mkurungenzi',
    email:       'quincyshisala@gmail.com',
    password:    'NetworkLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Networking and Partnerships',
  },
  {
    name:        'Brian Kipkurui',
    email:       'briankipkurui432@gmail.com',
    password:    'DebateLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Debate and public discourse',
  },
  {
    name:        'Rebecca Muhonj',
    email:       'muhonjarebecca0@gmail.com',
    password:    'DebateLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Debate and public discourse',
  },
  {
    name:        'Timan Mdamu',
    email:       'timanmdamu@gmail.com',
    password:    'ParlLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Parliamentary and civic engagement',
  },
  {
    name:        'Irene Ibrahim',
    email:       'irenesuntai578@gmail.com',
    password:    'ImpactLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Social impact and outreach',
  },
  {
    name:        'Kimberly Ochanda',
    email:       'kimberlyochanda@gmail.com',
    password:    'ImpactLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Social impact and outreach',
  },
  {
    name:        'Mike Ross',               // also merch head
    email:       'mikemisiko75@gmail.com',  // same account, skip if exists
    password:    'LexFounder@2024!',
    role:        'founder',
    institution: 'Lex Society',
    dept_name:   'Merchandise and Branding',
  },
  {
    name:        'Reagan Adala',
    email:       'dr.adala25@gmail.com',
    password:    'FinanceLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Finance and Administration',
  },
  {
    name:        'Gloria Jeptoo',
    email:       'gjeptoo70@gmail.com',
    password:    'EventsLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Events and Hospitality',
  },
  {
    name:        'David Baker',
    email:       'davekaris40@gmail.com',
    password:    'EventsLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Events and Hospitality',
  },
  {
    name:        'Becky Gitonga',
    email:       'gakiipamwel@gmail.com',
    password:    'MediaLex#2024',
    role:        'dept_head',
    institution: 'Lex Society',
    dept_name:   'Media and Podcasts',
  },
];

async function seed() {
  console.log('\n🌱  Seeding user accounts…\n');

  for (const u of users) {
    // Skip duplicates (same email may appear twice for Mike Ross)
    const exists = await new Promise(resolve =>
      db.get(`SELECT id FROM users WHERE email = ?`, [u.email], (err, row) => resolve(row))
    );

    if (exists) {
      console.log(`⏭   Skipped  (already exists): ${u.name} <${u.email}>`);
      continue;
    }

    const hashed = await bcrypt.hash(u.password, SALT_ROUNDS);

    // Insert user
    const userId = await new Promise((resolve, reject) =>
      db.run(
        `INSERT INTO users (name, email, password, institution, role) VALUES (?,?,?,?,?)`,
        [u.name, u.email, hashed, u.institution, u.role],
        function(err) { if (err) reject(err); else resolve(this.lastID); }
      )
    );

    // If dept_head, link to department by name
    if (u.role === 'dept_head' && u.dept_name) {
      const dept = await new Promise(resolve =>
        db.get(`SELECT id FROM departments WHERE LOWER(name) LIKE ?`,
          [`%${u.dept_name.toLowerCase().split(' ')[0]}%`],
          (err, row) => resolve(row))
      );

      if (dept) {
        await new Promise(resolve =>
          db.run(`UPDATE users SET department_id = ? WHERE id = ?`, [dept.id, userId], resolve)
        );
        // Set head on dept if not already set
        await new Promise(resolve =>
          db.run(`UPDATE departments SET head_user_id = ? WHERE id = ? AND head_user_id IS NULL`,
            [userId, dept.id], resolve)
        );
        console.log(`✅  Created: ${u.name} <${u.email}> → ${u.dept_name}  [pwd: ${u.password}]`);
      } else {
        console.log(`✅  Created: ${u.name} <${u.email}> (dept "${u.dept_name}" not found in DB — assign manually)  [pwd: ${u.password}]`);
      }
    } else {
      console.log(`✅  Created: ${u.name} <${u.email}> [role: ${u.role}]  [pwd: ${u.password}]`);
    }
  }

  console.log('\n✨  Done. Share passwords with each person and ask them to change immediately.\n');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
