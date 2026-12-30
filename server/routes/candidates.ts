import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { getPool, query } from '../../db/pool.js';
import { requirePageAccess } from '../lib/auth.js';

export async function listCandidates(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'candidates');
  if (!user) return;

  const url = new URL(req.url || '/', 'http://localhost');
  const search = (url.searchParams.get('search') || '').trim();
  const status = (url.searchParams.get('status') || '').trim();
  const gender = (url.searchParams.get('gender') || '').trim();

  const where: string[] = [];
  const params: any[] = [];

  if (search) {
    where.push(`(candidate_code LIKE ? OR candidate_name LIKE ? OR email LIKE ? OR mobile LIKE ? OR username LIKE ? OR college_name LIKE ?)`);
    const like = `%${search}%`;
    params.push(like, like, like, like, like, like);
  }
  if (status) {
    where.push(`status = ?`);
    params.push(status);
  }
  if (gender) {
    where.push(`gender = ?`);
    params.push(gender);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await query(
    `SELECT id, candidate_code, candidate_name, email, mobile, gender, dob, qualification,
            college_name, department, passed_out_year, address, registration_date, username, status, created_at
     FROM candidates ${whereSql}
     ORDER BY id DESC`,
    params
  );

  res.json(rows);
}

export async function createCandidate(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'candidates');
  if (!user) return;

  const {
    candidate_name,
    email,
    mobile,
    gender,
    dob,
    qualification,
    college_name,
    department,
    passed_out_year,
    address,
    registration_date,
    username,
    password,
    status = 'Active',
  } = req.body || {};

  if (!candidate_name || !email || !mobile || !username || !password) {
    return res.status(400).json({ error: 'Candidate Name, Email, Mobile, Username, and Password are required.' });
  }

  const pool = getPool();
  const [maxRow]: any = await pool.execute(`SELECT COALESCE(MAX(id), 0) AS maxId FROM candidates`);
  const nextNum = Number(maxRow[0]?.maxId || 0) + 1;
  const candidateCode = `CND-${String(nextNum).padStart(4, '0')}`;
  const hash = await bcrypt.hash(String(password), 10);

  const [result]: any = await pool.execute(
    `INSERT INTO candidates
     (candidate_code, candidate_name, email, mobile, gender, dob, qualification, college_name, department, passed_out_year, address, registration_date, username, password_hash, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      candidateCode,
      String(candidate_name).trim(),
      String(email).trim(),
      String(mobile).trim(),
      gender || null,
      dob || null,
      qualification || null,
      college_name || null,
      department || null,
      passed_out_year ? Number(passed_out_year) : null,
      address || null,
      registration_date || new Date().toISOString().slice(0, 10),
      String(username).trim(),
      hash,
      status,
    ]
  );

  res.status(201).json({ id: result.insertId, candidate_code: candidateCode });
}

export async function updateCandidate(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'candidates');
  if (!user) return;

  const {
    candidate_name,
    email,
    mobile,
    gender,
    dob,
    qualification,
    college_name,
    department,
    passed_out_year,
    address,
    registration_date,
    username,
    password,
    status = 'Active',
  } = req.body || {};

  if (!candidate_name || !email || !mobile || !username) {
    return res.status(400).json({ error: 'Candidate Name, Email, Mobile, and Username are required.' });
  }

  const pool = getPool();
  if (password && String(password).trim()) {
    const hash = await bcrypt.hash(String(password), 10);
    await pool.execute(
      `UPDATE candidates
       SET candidate_name = ?, email = ?, mobile = ?, gender = ?, dob = ?, qualification = ?,
           college_name = ?, department = ?, passed_out_year = ?, address = ?, registration_date = ?,
           username = ?, password_hash = ?, status = ?
       WHERE id = ?`,
      [
        String(candidate_name).trim(),
        String(email).trim(),
        String(mobile).trim(),
        gender || null,
        dob || null,
        qualification || null,
        college_name || null,
        department || null,
        passed_out_year ? Number(passed_out_year) : null,
        address || null,
        registration_date || null,
        String(username).trim(),
        hash,
        status,
        Number(id),
      ]
    );
  } else {
    await pool.execute(
      `UPDATE candidates
       SET candidate_name = ?, email = ?, mobile = ?, gender = ?, dob = ?, qualification = ?,
           college_name = ?, department = ?, passed_out_year = ?, address = ?, registration_date = ?,
           username = ?, status = ?
       WHERE id = ?`,
      [
        String(candidate_name).trim(),
        String(email).trim(),
        String(mobile).trim(),
        gender || null,
        dob || null,
        qualification || null,
        college_name || null,
        department || null,
        passed_out_year ? Number(passed_out_year) : null,
        address || null,
        registration_date || null,
        String(username).trim(),
        status,
        Number(id),
      ]
    );
  }

  res.json({ success: true });
}

export async function deleteCandidate(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'candidates');
  if (!user) return;

  const pool = getPool();
  await pool.execute(`DELETE FROM candidates WHERE id = ?`, [Number(id)]);
  res.json({ success: true });
}

export async function bulkCreateCandidates(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'candidates');
  if (!user) return;

  const { candidates } = req.body || {};
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return res.status(400).json({ error: 'No candidate rows provided.' });
  }

  const pool = getPool();
  const [maxRow]: any = await pool.execute(`SELECT COALESCE(MAX(id), 0) AS maxId FROM candidates`);
  let nextNum = Number(maxRow[0]?.maxId || 0) + 1;

  let created = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const row = candidates[i] || {};
    const name = String(row.candidate_name || '').trim();
    const email = String(row.email || '').trim();
    const mobile = String(row.mobile || '').trim();
    const username = String(row.username || email || '').trim();
    const rawPass = String(row.password || 'pass123').trim();

    if (!name || !email || !mobile || !username) {
      skipped++;
      errors.push(`Row ${i + 1}: Missing required Name, Email, or Mobile.`);
      continue;
    }

    const candidateCode = `CND-${String(nextNum).padStart(4, '0')}`;
    const hash = await bcrypt.hash(rawPass, 10);

    try {
      await pool.execute(
        `INSERT INTO candidates
         (candidate_code, candidate_name, email, mobile, gender, dob, qualification, college_name, department, passed_out_year, address, registration_date, username, password_hash, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          candidateCode,
          name,
          email,
          mobile,
          row.gender ? String(row.gender).trim() : null,
          row.dob ? String(row.dob).trim() : null,
          row.qualification ? String(row.qualification).trim() : null,
          row.college_name ? String(row.college_name).trim() : null,
          row.department ? String(row.department).trim() : null,
          row.passed_out_year ? Number(row.passed_out_year) : null,
          row.address ? String(row.address).trim() : null,
          row.registration_date ? String(row.registration_date).trim() : new Date().toISOString().slice(0, 10),
          username,
          hash,
          row.status === 'Inactive' ? 'Inactive' : 'Active',
        ]
      );
      nextNum++;
      created++;
    } catch (err: any) {
      skipped++;
      if (err?.code === 'ER_DUP_ENTRY') {
        errors.push(`Row ${i + 1} (${email}): Duplicate email or username.`);
      } else {
        errors.push(`Row ${i + 1} (${email}): ${err?.message || 'Insert failed'}`);
      }
    }
  }

  res.status(201).json({ created, skipped, errors: errors.slice(0, 20) });
}
