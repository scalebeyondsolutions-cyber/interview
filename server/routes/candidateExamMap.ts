import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getPool, query } from '../../db/pool.js';
import { requirePageAccess } from '../lib/auth.js';

export async function listCandidateExamMaps(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'candidate_exam_map');
  if (!user) return;

  const url = new URL(req.url || '/', 'http://localhost');
  const candidateId = url.searchParams.get('candidateId');
  const examId = url.searchParams.get('examId');
  const status = url.searchParams.get('status');
  const search = (url.searchParams.get('search') || '').trim();

  const where: string[] = [];
  const params: any[] = [];

  if (candidateId) {
    where.push(`cem.candidate_id = ?`);
    params.push(Number(candidateId));
  }
  if (examId) {
    where.push(`cem.exam_id = ?`);
    params.push(Number(examId));
  }
  if (status) {
    where.push(`cem.status = ?`);
    params.push(status);
  }
  if (search) {
    where.push(`(c.candidate_name LIKE ? OR c.candidate_code LIKE ? OR e.exam_name LIKE ? OR e.exam_code LIKE ?)`);
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const maps = await query(
    `SELECT cem.*, c.candidate_code, c.candidate_name, c.email,
            e.exam_code, e.exam_name, e.duration_minutes, e.total_marks
     FROM candidate_exam_map cem
     INNER JOIN candidates c ON c.id = cem.candidate_id
     INNER JOIN exams e ON e.id = cem.exam_id
     ${whereSql}
     ORDER BY cem.id DESC`,
    params
  );

  const candidates = await query(
    `SELECT id, candidate_code, candidate_name, email, mobile, college_name, department
     FROM candidates WHERE status = 'Active' ORDER BY candidate_name ASC`
  );
  const exams = await query(
    `SELECT id, exam_code, exam_name, total_questions, total_marks FROM exams WHERE status = 'Active' ORDER BY exam_name ASC`
  );

  res.json({ maps, candidates, exams });
}

function toMysqlUtc(val: string | null | undefined): string | null {
  if (!val) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

export async function createCandidateExamMaps(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'candidate_exam_map');
  if (!user) return;

  const {
    candidateIds = [],
    examIds = [],
    available_from,
    available_to,
    attempt_limit = 1,
    allowDuplicate = false,
  } = req.body || {};

  if (!Array.isArray(candidateIds) || candidateIds.length === 0 || !Array.isArray(examIds) || examIds.length === 0) {
    return res.status(400).json({ error: 'Select at least one candidate and one exam.' });
  }

  const pool = getPool();
  let created = 0;
  let skipped = 0;

  for (const cid of candidateIds) {
    for (const eid of examIds) {
      if (!allowDuplicate) {
        const existing = await query<{ id: number }>(
          `SELECT id FROM candidate_exam_map WHERE candidate_id = ? AND exam_id = ? LIMIT 1`,
          [Number(cid), Number(eid)]
        );
        if (existing.length > 0) {
          skipped++;
          continue;
        }
      }
      await pool.execute(
        `INSERT INTO candidate_exam_map (candidate_id, exam_id, assignment_date, available_from, available_to, attempt_limit, status)
         VALUES (?, ?, NOW(), ?, ?, ?, 'Assigned')`,
        [
          Number(cid),
          Number(eid),
          toMysqlUtc(available_from),
          toMysqlUtc(available_to),
          Math.max(1, Number(attempt_limit)),
        ]
      );
      created++;
    }
  }

  res.status(201).json({ created, skipped });
}

export async function updateCandidateExamMap(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'candidate_exam_map');
  if (!user) return;

  const { available_from, available_to, attempt_limit = 1, status = 'Assigned' } = req.body || {};
  const pool = getPool();
  await pool.execute(
    `UPDATE candidate_exam_map
     SET available_from = ?, available_to = ?, attempt_limit = ?, status = ?
     WHERE id = ?`,
    [
      toMysqlUtc(available_from),
      toMysqlUtc(available_to),
      Math.max(1, Number(attempt_limit)),
      status,
      Number(id),
    ]
  );
  res.json({ success: true });
}

export async function deleteCandidateExamMap(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'candidate_exam_map');
  if (!user) return;

  const pool = getPool();
  await pool.execute(`DELETE FROM candidate_exam_map WHERE id = ?`, [Number(id)]);
  res.json({ success: true });
}
