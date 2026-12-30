import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getPool, query } from '../../db/pool.js';
import { requirePageAccess } from '../lib/auth.js';

export async function listQuestions(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'questions');
  if (!user) return;

  const url = new URL(req.url || '/', 'http://localhost');
  const search = (url.searchParams.get('search') || '').trim();
  const subject = (url.searchParams.get('subject') || '').trim();
  const difficulty = (url.searchParams.get('difficulty') || '').trim();
  const status = (url.searchParams.get('status') || '').trim();
  const all = url.searchParams.get('all') === 'true';
  const page = Math.max(1, Number(url.searchParams.get('page') || 1));
  const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit') || 25)));

  const where: string[] = [];
  const params: any[] = [];

  if (search) {
    where.push(`(question_code LIKE ? OR question_text LIKE ? OR subject LIKE ?)`);
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (subject) {
    where.push(`subject = ?`);
    params.push(subject);
  }
  if (difficulty) {
    where.push(`difficulty = ?`);
    params.push(difficulty);
  }
  if (status) {
    where.push(`status = ?`);
    params.push(status);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const subjectsRows = await query<{ subject: string }>(
    `SELECT DISTINCT subject FROM questions ORDER BY subject ASC`
  );
  const subjects = subjectsRows.map((r) => r.subject);

  if (all) {
    const items = await query(
      `SELECT * FROM questions ${whereSql} ORDER BY id DESC`,
      params
    );
    return res.json({ items, total: items.length, page: 1, totalPages: 1, subjects });
  }

  const [countRow] = await query<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM questions ${whereSql}`,
    params
  );
  const total = Number(countRow?.cnt || 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;

  const safeLimit = Math.floor(limit);
  const safeOffset = Math.floor(offset);

  const items = await query(
    `SELECT * FROM questions ${whereSql} ORDER BY id DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`,
    params
  );

  res.json({ items, total, page, totalPages, subjects });
}

export async function createQuestion(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'questions');
  if (!user) return;

  const {
    question_text,
    question_type = 'MCQ',
    option_a,
    option_b,
    option_c,
    option_d,
    correct_answer,
    subject,
    difficulty = 'Medium',
    marks = 1,
    negative_marks = 0,
    status = 'Active',
  } = req.body || {};

  if (!question_text || !option_a || !option_b || !option_c || !option_d || !correct_answer || !subject) {
    return res.status(400).json({ error: 'All question fields, options, correct answer, and subject are required.' });
  }

  const pool = getPool();
  const [maxRow]: any = await pool.execute(`SELECT COALESCE(MAX(id), 0) AS maxId FROM questions`);
  const nextNum = Number(maxRow[0]?.maxId || 0) + 1;
  const questionCode = `Q-${String(nextNum).padStart(4, '0')}`;

  const [result]: any = await pool.execute(
    `INSERT INTO questions
     (question_code, question_text, question_type, option_a, option_b, option_c, option_d, correct_answer, subject, difficulty, marks, negative_marks, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      questionCode,
      question_text,
      question_type,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_answer,
      subject,
      difficulty,
      Number(marks),
      Number(negative_marks),
      status,
    ]
  );

  res.status(201).json({ id: result.insertId, question_code: questionCode });
}

export async function updateQuestion(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'questions');
  if (!user) return;

  const {
    question_text,
    question_type = 'MCQ',
    option_a,
    option_b,
    option_c,
    option_d,
    correct_answer,
    subject,
    difficulty = 'Medium',
    marks = 1,
    negative_marks = 0,
    status = 'Active',
  } = req.body || {};

  if (!question_text || !option_a || !option_b || !option_c || !option_d || !correct_answer || !subject) {
    return res.status(400).json({ error: 'All question fields, options, correct answer, and subject are required.' });
  }

  const pool = getPool();
  await pool.execute(
    `UPDATE questions
     SET question_text = ?, question_type = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?,
         correct_answer = ?, subject = ?, difficulty = ?, marks = ?, negative_marks = ?, status = ?
     WHERE id = ?`,
    [
      question_text,
      question_type,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_answer,
      subject,
      difficulty,
      Number(marks),
      Number(negative_marks),
      status,
      Number(id),
    ]
  );

  res.json({ success: true });
}

export async function deleteQuestion(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'questions');
  if (!user) return;

  const pool = getPool();
  await pool.execute(`DELETE FROM questions WHERE id = ?`, [Number(id)]);
  res.json({ success: true });
}

export async function bulkCreateQuestions(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'questions');
  if (!user) return;

  const { questions } = req.body || {};
  if (!Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: 'No question rows provided.' });
  }

  const pool = getPool();
  const [maxRow]: any = await pool.execute(`SELECT COALESCE(MAX(id), 0) AS maxId FROM questions`);
  let nextNum = Number(maxRow[0]?.maxId || 0) + 1;

  let created = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (let i = 0; i < questions.length; i++) {
    const row = questions[i] || {};
    const questionText = String(row.question_text || '').trim();
    const optionA = String(row.option_a || '').trim();
    const optionB = String(row.option_b || '').trim();
    const optionC = String(row.option_c || '').trim();
    const optionD = String(row.option_d || '').trim();
    const correctAnswer = String(row.correct_answer || '').trim().toUpperCase();
    const subject = String(row.subject || '').trim();

    if (!questionText || !optionA || !optionB || !optionC || !optionD || !['A', 'B', 'C', 'D'].includes(correctAnswer) || !subject) {
      skipped++;
      errors.push(`Row ${i + 1}: Missing required question text, options A-D, valid correct answer (A/B/C/D), or subject.`);
      continue;
    }

    const diffRaw = String(row.difficulty || 'Medium').trim();
    const difficulty = ['Easy', 'Medium', 'Hard'].includes(diffRaw) ? diffRaw : 'Medium';
    const status = String(row.status || 'Active').trim() === 'Inactive' ? 'Inactive' : 'Active';
    const questionCode = `Q-${String(nextNum).padStart(4, '0')}`;

    try {
      await pool.execute(
        `INSERT INTO questions
         (question_code, question_text, question_type, option_a, option_b, option_c, option_d, correct_answer, subject, difficulty, marks, negative_marks, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          questionCode,
          questionText,
          String(row.question_type || 'MCQ').trim() || 'MCQ',
          optionA,
          optionB,
          optionC,
          optionD,
          correctAnswer,
          subject,
          difficulty,
          Number(row.marks || 1),
          Number(row.negative_marks || 0),
          status,
        ]
      );
      nextNum++;
      created++;
    } catch (err: any) {
      skipped++;
      errors.push(`Row ${i + 1}: ${err?.message || 'Insert failed'}`);
    }
  }

  res.status(201).json({ created, skipped, errors: errors.slice(0, 20) });
}
