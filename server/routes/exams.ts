import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getPool, query } from '../../db/pool.js';
import { requirePageAccess } from '../lib/auth.js';

export async function listExams(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'exams');
  if (!user) return;

  const exams = await query(
    `SELECT e.*, COUNT(eq.question_id) AS mapped_question_count
     FROM exams e
     LEFT JOIN exam_questions eq ON eq.exam_id = e.id
     GROUP BY e.id
     ORDER BY e.id DESC`
  );
  res.json(exams);
}

export async function getExam(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'exams');
  if (!user) return;

  const rows = await query(`SELECT * FROM exams WHERE id = ?`, [Number(id)]);
  if (!rows[0]) return res.status(404).json({ error: 'Exam not found.' });

  const questions = await query(
    `SELECT q.*, eq.sequence_order
     FROM exam_questions eq
     INNER JOIN questions q ON q.id = eq.question_id
     WHERE eq.exam_id = ?
     ORDER BY eq.sequence_order ASC, eq.id ASC`,
    [Number(id)]
  );

  res.json({ exam: rows[0], questions });
}

export async function createExam(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'exams');
  if (!user) return;

  const {
    exam_name,
    exam_code,
    description,
    duration_minutes = 60,
    total_marks,
    pass_marks = 0,
    start_date,
    end_date,
    instructions,
    randomize_questions = 0,
    allow_retake = 0,
    status = 'Active',
    questionIds = [],
  } = req.body || {};

  if (!exam_name || !exam_code) {
    return res.status(400).json({ error: 'Exam Name and Exam Code are required.' });
  }

  const qIds: number[] = Array.isArray(questionIds) ? questionIds.map(Number) : [];
  let computedMarks = Number(total_marks || 0);
  if (qIds.length > 0 && (total_marks === undefined || total_marks === null || Number(total_marks) === 0)) {
    const placeholders = qIds.map(() => '?').join(',');
    const [sumRow] = await query<{ total: number }>(
      `SELECT COALESCE(SUM(marks), 0) AS total FROM questions WHERE id IN (${placeholders})`,
      qIds
    );
    computedMarks = Number(sumRow?.total || 0);
  }

  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result]: any = await conn.execute(
      `INSERT INTO exams
       (exam_code, exam_name, description, duration_minutes, total_questions, total_marks, pass_marks, start_date, end_date, instructions, randomize_questions, allow_retake, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(exam_code).trim(),
        String(exam_name).trim(),
        description || null,
        Number(duration_minutes),
        qIds.length,
        computedMarks,
        Number(pass_marks),
        start_date || null,
        end_date || null,
        instructions || null,
        randomize_questions ? 1 : 0,
        allow_retake ? 1 : 0,
        status,
      ]
    );
    const examId = result.insertId;
    for (let i = 0; i < qIds.length; i++) {
      await conn.execute(
        `INSERT INTO exam_questions (exam_id, question_id, sequence_order) VALUES (?, ?, ?)`,
        [examId, qIds[i], i + 1]
      );
    }
    await conn.commit();
    res.status(201).json({ id: examId });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateExam(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'exams');
  if (!user) return;

  const {
    exam_name,
    exam_code,
    description,
    duration_minutes = 60,
    total_marks,
    pass_marks = 0,
    start_date,
    end_date,
    instructions,
    randomize_questions = 0,
    allow_retake = 0,
    status = 'Active',
    questionIds = [],
  } = req.body || {};

  if (!exam_name || !exam_code) {
    return res.status(400).json({ error: 'Exam Name and Exam Code are required.' });
  }

  const qIds: number[] = Array.isArray(questionIds) ? questionIds.map(Number) : [];
  let computedMarks = Number(total_marks || 0);
  if (qIds.length > 0 && (total_marks === undefined || total_marks === null || Number(total_marks) === 0)) {
    const placeholders = qIds.map(() => '?').join(',');
    const [sumRow] = await query<{ total: number }>(
      `SELECT COALESCE(SUM(marks), 0) AS total FROM questions WHERE id IN (${placeholders})`,
      qIds
    );
    computedMarks = Number(sumRow?.total || 0);
  }

  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      `UPDATE exams
       SET exam_code = ?, exam_name = ?, description = ?, duration_minutes = ?, total_questions = ?,
           total_marks = ?, pass_marks = ?, start_date = ?, end_date = ?, instructions = ?,
           randomize_questions = ?, allow_retake = ?, status = ?
       WHERE id = ?`,
      [
        String(exam_code).trim(),
        String(exam_name).trim(),
        description || null,
        Number(duration_minutes),
        qIds.length,
        computedMarks,
        Number(pass_marks),
        start_date || null,
        end_date || null,
        instructions || null,
        randomize_questions ? 1 : 0,
        allow_retake ? 1 : 0,
        status,
        Number(id),
      ]
    );
    await conn.execute(`DELETE FROM exam_questions WHERE exam_id = ?`, [Number(id)]);
    for (let i = 0; i < qIds.length; i++) {
      await conn.execute(
        `INSERT INTO exam_questions (exam_id, question_id, sequence_order) VALUES (?, ?, ?)`,
        [Number(id), qIds[i], i + 1]
      );
    }
    await conn.commit();
    res.json({ success: true });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function deleteExam(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'exams');
  if (!user) return;

  const pool = getPool();
  await pool.execute(`DELETE FROM exams WHERE id = ?`, [Number(id)]);
  res.json({ success: true });
}
