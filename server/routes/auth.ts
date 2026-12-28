import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { query } from '../../db/pool.js';
import { getRolePages, requireAuth, signToken } from '../lib/auth.js';

export async function handlePublicSettings(_req: VercelRequest, res: VercelResponse) {
  try {
    const rows = await query(
      `SELECT company_name, description, logo_url FROM app_settings WHERE id = 1`
    );
    res.json(
      rows[0] || {
        company_name: 'Apex Exam Portal',
        description: 'Enterprise Online Examination Platform',
        logo_url: '',
      }
    );
  } catch (err: any) {
    res.json({
      company_name: 'Apex Exam Portal',
      description: 'Enterprise Online Examination Platform',
      logo_url: '',
      dbNotInitialized: err?.code === 'ER_NO_SUCH_TABLE',
    });
  }
}

export async function handleLogin(req: VercelRequest, res: VercelResponse) {
  const { username, password, loginType } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  if (loginType === 'candidate') {
    const candidates = await query<any>(
      `SELECT id, candidate_code, candidate_name, email, username, password_hash, status
       FROM candidates
       WHERE username = ?`,
      [username.trim()]
    );
    const cand = candidates[0];
    if (!cand) {
      return res.status(401).json({ error: 'Invalid candidate username or password.' });
    }
    if (cand.status !== 'Active') {
      return res.status(403).json({ error: 'Your candidate account is inactive. Contact administrator.' });
    }
    const ok = await bcrypt.compare(password, cand.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid candidate username or password.' });
    }

    const roles = await query<any>(`SELECT id, name FROM roles WHERE name = 'Candidate' LIMIT 1`);
    const candidateRole = roles[0];
    if (!candidateRole) {
      return res.status(500).json({ error: 'Candidate role not configured in system.' });
    }

    const allowedPages = await getRolePages(candidateRole.id);
    const payload = {
      userId: cand.id,
      username: cand.username,
      fullName: cand.candidate_name,
      roleId: candidateRole.id,
      roleName: candidateRole.name,
      userType: 'candidate' as const,
    };

    const token = signToken(payload);
    return res.json({ token, user: payload, allowedPages });
  }

  // Staff / Admin login
  const users = await query<any>(
    `SELECT u.id, u.username, u.password_hash, u.full_name, u.email, u.role_id, u.is_active, r.name AS role_name
     FROM users u
     INNER JOIN roles r ON r.id = u.role_id
     WHERE u.username = ?`,
    [username.trim()]
  );
  const user = users[0];
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'User account is inactive.' });
  }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const allowedPages = await getRolePages(user.role_id);
  const payload = {
    userId: user.id,
    username: user.username,
    fullName: user.full_name,
    roleId: user.role_id,
    roleName: user.role_name,
    userType: 'staff' as const,
  };

  const token = signToken(payload);
  return res.json({ token, user: payload, allowedPages });
}

export async function handleMe(req: VercelRequest, res: VercelResponse) {
  const user = requireAuth(req, res);
  if (!user) return;

  const allowedPages = await getRolePages(user.roleId);

  // Recent notifications
  let notifications: any[] = [];
  if (user.userType === 'candidate') {
    notifications = await query(
      `SELECT cem.id, e.exam_name AS title, CONCAT('Exam ', cem.status) AS message, cem.assignment_date AS created_at
       FROM candidate_exam_map cem
       INNER JOIN exams e ON e.id = cem.exam_id
       WHERE cem.candidate_id = ?
       ORDER BY cem.assignment_date DESC LIMIT 5`,
      [user.userId]
    );
  } else {
    notifications = await query(
      `SELECT ea.id, e.exam_name AS title,
              CONCAT(c.candidate_name, ' — ', ea.status, ' (', ea.result_status, ')') AS message,
              COALESCE(ea.submitted_at, ea.started_at) AS created_at
       FROM exam_attempts ea
       INNER JOIN candidates c ON c.id = ea.candidate_id
       INNER JOIN exams e ON e.id = ea.exam_id
       ORDER BY COALESCE(ea.submitted_at, ea.started_at) DESC LIMIT 5`
    );
  }

  res.json({ user, allowedPages, notifications });
}
