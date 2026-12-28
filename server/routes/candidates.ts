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
