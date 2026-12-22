import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { createDbConfig, closePool, getPool } from '../api/_lib/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '../db/schema.sql');
const shouldSeed = process.argv.includes('--seed');

async function main() {
  const cfg = createDbConfig();
  console.log(`Connecting to MySQL/TiDB host=${cfg.host || 'from-url'} db=${cfg.database || 'default'} ssl=${Boolean(cfg.ssl)}...`);

  const pool = getPool();

  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  const cleanedSql = schemaSql
    .replace(/^\s*--.*$/gm, '')
    .trim();
  const statements = cleanedSql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const statement of statements) {
    await pool.query(statement);
  }
  console.log(`Schema initialized (${statements.length} statements applied).`);

  if (shouldSeed) {
    const demoEmail = (process.env.SEED_DEMO_EMAIL || 'demo@preppulse.dev').toLowerCase();
    const demoPassword = process.env.SEED_DEMO_PASSWORD || 'Demo@1234';
    const demoName = process.env.SEED_DEMO_NAME || 'Alex Morgan';

    const [existingUsers] = await pool.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [demoEmail]);
    let userId;

    if (existingUsers.length > 0) {
      userId = existingUsers[0].id;
      console.log(`Demo user already exists: ${demoEmail} (id=${userId})`);
    } else {
      const passwordHash = await bcrypt.hash(demoPassword, 10);
      const [result] = await pool.execute(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [demoName, demoEmail, passwordHash, 'Hiring Manager']
      );
      userId = result.insertId;
      console.log(`Created demo user: ${demoEmail} / ${demoPassword}`);
    }

    const [countRows] = await pool.execute(
      'SELECT COUNT(*) AS count FROM interviews WHERE user_id = ?',
      [userId]
    );

    if (countRows[0].count === 0) {
      const now = new Date();
      const offsetHours = (hours) => {
        const d = new Date(now.getTime() + hours * 3600 * 1000);
        return d.toISOString().slice(0, 19).replace('T', ' ');
      };

      const seedRows = [
        [
          userId,
          'Maya Patel',
          'maya.patel@example.com',
          'Senior Frontend Engineer',
          'Core Product',
          'System Design',
          'Alex Morgan',
          offsetHours(5),
          60,
          'scheduled',
          null,
          'https://meet.google.com/abc-defg-hij',
          'Focus on React rendering performance, state architecture, and accessibility.',
        ],
        [
          userId,
          'Daniel Brooks',
          'daniel.brooks@example.com',
          'Backend Engineer (Node.js)',
          'Platform API',
          'Technical Round',
          'Priya Nair',
          offsetHours(26),
          45,
          'scheduled',
          null,
          'https://meet.google.com/klm-nopq-rst',
          'Cover REST API design, MySQL indexing, and distributed transaction handling in TiDB.',
        ],
        [
          userId,
          'Sofia Chen',
          'sofia.chen@example.com',
          'Full-Stack Engineer',
          'Growth Engineering',
          'Hiring Manager',
          'Alex Morgan',
          offsetHours(-4),
          45,
          'in_progress',
          null,
          'https://meet.google.com/uvw-xyza-bcd',
          'Strong portfolio with Next.js and serverless deployments. Discussing team ownership.',
        ],
        [
          userId,
          'Liam OConnor',
          'liam.oconnor@example.com',
          'Staff Frontend Engineer',
          'Design Systems',
          'Final Panel',
          'Jordan Lee',
          offsetHours(-30),
          60,
          'passed',
          92,
          '',
          'Excellent communication and deep knowledge of CSS architecture and component APIs.',
        ],
        [
          userId,
          'Hannah Kim',
          'hannah.kim@example.com',
          'Data Engineer',
          'Analytics',
          'SQL & Modeling',
          'Marcus Rivera',
          offsetHours(-52),
          45,
          'completed',
          81,
          '',
          'Solid SQL fundamentals. Waiting on final debrief from the analytics lead.',
        ],
        [
          userId,
          'Noah Alvarez',
          'noah.alvarez@example.com',
          'DevOps Engineer',
          'Infrastructure',
          'Technical Screen',
          'Priya Nair',
          offsetHours(-96),
          30,
          'rejected',
          54,
          '',
          'Good CI/CD basics, but needs more experience with production database observability.',
        ],
      ];

      await pool.query(
        `INSERT INTO interviews (
          user_id, candidate_name, candidate_email, role_title, company_or_team,
          round_name, interviewer_name, scheduled_at, duration_minutes, status,
          score, meeting_link, notes
        ) VALUES ?`,
        [seedRows]
      );
      console.log(`Seeded ${seedRows.length} sample interviews.`);
    } else {
      console.log(`Skipped interview seed (${countRows[0].count} rows already exist).`);
    }
  }
}

main()
  .catch((err) => {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
