import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getPool, query } from '../../db/pool.js';
import { requirePageAccess } from '../lib/auth.js';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function finalizeAttempt(attemptId: number, autoSubmitted: boolean) {
  const pool = getPool();
  const attempts = await query<any>(
    `SELECT ea.*, e.pass_marks, e.total_marks AS exam_total_marks
     FROM exam_attempts ea
     INNER JOIN exams e ON e.id = ea.exam_id
     WHERE ea.id = ?`,
    [attemptId]
  );
  const attempt = attempts[0];
  if (!attempt || attempt.status !== 'In Progress') return attempt;

  const questionIds: number[] =
    typeof attempt.question_order === 'string'
      ? JSON.parse(attempt.question_order)
      : attempt.question_order;

  const placeholders = questionIds.length ? questionIds.map(() => '?').join(',') : '0';
  const questions = questionIds.length
    ? await query<any>(
        `SELECT id, correct_answer, marks, negative_marks FROM questions WHERE id IN (${placeholders})`,
        questionIds
      )
    : [];

  const qMap = new Map<number, any>();
  let totalPossibleMarks = 0;
  for (const q of questions) {
    qMap.set(q.id, q);
    totalPossibleMarks += Number(q.marks);
  }
  if (Number(attempt.exam_total_marks) > 0) {
    totalPossibleMarks = Number(attempt.exam_total_marks);
  }

  const savedAnswers = await query<any>(
    `SELECT id, question_id, selected_option FROM exam_answers WHERE attempt_id = ?`,
    [attemptId]
  );

  let attemptedQuestions = 0;
  let correctAnswers = 0;
  let wrongAnswers = 0;
  let obtainedMarks = 0;

  for (const ans of savedAnswers) {
    if (!ans.selected_option) continue;
    attemptedQuestions++;
    const q = qMap.get(ans.question_id);
    if (!q) continue;

    if (ans.selected_option === q.correct_answer) {
      correctAnswers++;
      const awarded = Number(q.marks);
      obtainedMarks += awarded;
      await pool.execute(
        `UPDATE exam_answers SET is_correct = 1, marks_awarded = ? WHERE id = ?`,
        [awarded, ans.id]
      );
    } else {
      wrongAnswers++;
      const neg = Number(q.negative_marks || 0);
      obtainedMarks -= neg;
      await pool.execute(
        `UPDATE exam_answers SET is_correct = 0, marks_awarded = ? WHERE id = ?`,
        [-neg, ans.id]
      );
    }
  }

  const percentage = totalPossibleMarks > 0 ? Math.max(0, (obtainedMarks / totalPossibleMarks) * 100) : 0;
  const resultStatus = obtainedMarks >= Number(attempt.pass_marks || 0) ? 'Pass' : 'Fail';
  const finalStatus = autoSubmitted ? 'Auto Submitted' : 'Submitted';

  await pool.execute(
    `UPDATE exam_attempts
     SET submitted_at = NOW(), status = ?, total_questions = ?, attempted_questions = ?,
         correct_answers = ?, wrong_answers = ?, total_marks = ?, obtained_marks = ?,
         percentage = ?, result_status = ?
     WHERE id = ?`,
    [
      finalStatus,
      questionIds.length,
      attemptedQuestions,
      correctAnswers,
      wrongAnswers,
      totalPossibleMarks,
      obtainedMarks,
      Number(percentage.toFixed(2)),
      resultStatus,
      attemptId,
    ]
  );

  await pool.execute(
    `UPDATE candidate_exam_map
     SET attempts_used = attempts_used + 1, status = 'Completed'
     WHERE id = ?`,
    [attempt.map_id]
  );

  const [updated] = await query(`SELECT * FROM exam_attempts WHERE id = ?`, [attemptId]);
  return updated;
}

export async function getMyExams(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'my_exams');
  if (!user) return;

  const rows = await query<any>(
    `SELECT cem.id AS map_id, cem.assignment_date, cem.available_from, cem.available_to,
            cem.attempt_limit, cem.attempts_used, cem.status AS map_status,
            e.id AS exam_id, e.exam_code, e.exam_name, e.description, e.duration_minutes,
            e.total_questions, e.total_marks, e.pass_marks, e.instructions, e.allow_retake,
            (SELECT ea.id FROM exam_attempts ea
             WHERE ea.map_id = cem.id AND ea.status = 'In Progress'
             ORDER BY ea.id DESC LIMIT 1) AS active_attempt_id
     FROM candidate_exam_map cem
     INNER JOIN exams e ON e.id = cem.exam_id
     WHERE cem.candidate_id = ? AND e.status = 'Active'
     ORDER BY cem.assignment_date DESC`,
    [user.userId]
  );

  res.json(rows);
}

export async function startOrResumeExam(req: VercelRequest, res: VercelResponse, mapId: string) {
  const user = await requirePageAccess(req, res, 'my_exams');
  if (!user) return;

  const maps = await query<any>(
    `SELECT cem.*, e.randomize_questions, e.allow_retake, e.duration_minutes, e.total_marks,
            (cem.available_from IS NOT NULL AND cem.available_from > UTC_TIMESTAMP()) AS not_yet_available,
            (cem.available_to IS NOT NULL AND cem.available_to < UTC_TIMESTAMP()) AS window_expired
     FROM candidate_exam_map cem
     INNER JOIN exams e ON e.id = cem.exam_id
     WHERE cem.id = ? AND cem.candidate_id = ?`,
    [Number(mapId), user.userId]
  );
  const map = maps[0];
  if (!map) return res.status(404).json({ error: 'Assigned exam not found.' });

  // Check if there is an existing In Progress attempt
  const existingInProgress = await query<any>(
    `SELECT id FROM exam_attempts WHERE map_id = ? AND status = 'In Progress' ORDER BY id DESC LIMIT 1`,
    [map.id]
  );
  if (existingInProgress[0]) {
    return res.json({ attemptId: existingInProgress[0].id });
  }

  // Check attempt limit
  if (map.attempts_used >= map.attempt_limit && !map.allow_retake) {
    return res.status(400).json({ error: 'Attempt limit reached for this exam.' });
  }

  // Check availability window using TiDB UTC_TIMESTAMP()
  if (Number(map.not_yet_available) === 1) {
    return res.status(400).json({ error: 'This exam is not yet available.' });
  }
  if (Number(map.window_expired) === 1) {
    return res.status(400).json({ error: 'The availability window for this exam has expired.' });
  }

  const eqRows = await query<{ question_id: number }>(
    `SELECT eq.question_id
     FROM exam_questions eq
     INNER JOIN questions q ON q.id = eq.question_id
     WHERE eq.exam_id = ? AND q.status = 'Active'
     ORDER BY eq.sequence_order ASC, eq.id ASC`,
    [map.exam_id]
  );

  if (eqRows.length === 0) {
    return res.status(400).json({ error: 'No active questions are configured for this exam.' });
  }

  let qIds = eqRows.map((r) => r.question_id);
  if (map.randomize_questions) {
    qIds = shuffleArray(qIds);
  }

  const pool = getPool();
  const [result]: any = await pool.execute(
    `INSERT INTO exam_attempts (map_id, candidate_id, exam_id, question_order, started_at, status, total_questions, total_marks)
     VALUES (?, ?, ?, ?, NOW(), 'In Progress', ?, ?)`,
    [map.id, user.userId, map.exam_id, JSON.stringify(qIds), qIds.length, Number(map.total_marks)]
  );

  await pool.execute(
    `UPDATE candidate_exam_map SET status = 'Started' WHERE id = ? AND status = 'Assigned'`,
    [map.id]
  );

  res.status(201).json({ attemptId: result.insertId });
}

export async function getAttemptState(req: VercelRequest, res: VercelResponse, attemptId: string) {
  const user = await requirePageAccess(req, res, 'my_exams');
  if (!user) return;

  const attempts = await query<any>(
    `SELECT ea.*, e.exam_name, e.exam_code, e.duration_minutes, e.instructions
     FROM exam_attempts ea
     INNER JOIN exams e ON e.id = ea.exam_id
     WHERE ea.id = ? AND ea.candidate_id = ?`,
    [Number(attemptId), user.userId]
  );
  const attempt = attempts[0];
  if (!attempt) return res.status(404).json({ error: 'Exam attempt not found.' });

  if (attempt.status !== 'In Progress') {
    return res.json({ finished: true, attempt });
  }

  const startedAt = new Date(attempt.started_at).getTime();
  const endTime = startedAt + Number(attempt.duration_minutes) * 60 * 1000;
  const remainingSeconds = Math.floor((endTime - Date.now()) / 1000);

  if (remainingSeconds <= 0) {
    const finalized = await finalizeAttempt(attempt.id, true);
    return res.json({ finished: true, expired: true, attempt: finalized });
  }

  const qIds: number[] =
    typeof attempt.question_order === 'string'
      ? JSON.parse(attempt.question_order)
      : attempt.question_order;

  const placeholders = qIds.map(() => '?').join(',');
  // Deliberately EXCLUDE correct_answer so candidates cannot view answers during the exam
  const qRows = await query<any>(
    `SELECT id, question_code, question_text, question_type, option_a, option_b, option_c, option_d, subject, marks, negative_marks
     FROM questions
     WHERE id IN (${placeholders})`,
    qIds
  );

  const qMap = new Map(qRows.map((q) => [q.id, q]));
  const orderedQuestions = qIds.map((id) => qMap.get(id)).filter(Boolean);

  const savedAnswers = await query<{ question_id: number; selected_option: string }>(
    `SELECT question_id, selected_option FROM exam_answers WHERE attempt_id = ?`,
    [attempt.id]
  );
  const answersMap: Record<number, string> = {};
  for (const a of savedAnswers) {
    if (a.selected_option) answersMap[a.question_id] = a.selected_option;
  }

  res.json({
    finished: false,
    attempt: {
      id: attempt.id,
      exam_name: attempt.exam_name,
      exam_code: attempt.exam_code,
      duration_minutes: attempt.duration_minutes,
      instructions: attempt.instructions,
      started_at: attempt.started_at,
    },
    remainingSeconds,
    questions: orderedQuestions,
    answers: answersMap,
  });
}

export async function saveAttemptAnswer(req: VercelRequest, res: VercelResponse, attemptId: string) {
  const user = await requirePageAccess(req, res, 'my_exams');
  if (!user) return;

  const { questionId, selectedOption } = req.body || {};
  if (!questionId) {
    return res.status(400).json({ error: 'questionId is required.' });
  }

  const attempts = await query<any>(
    `SELECT id, status FROM exam_attempts WHERE id = ? AND candidate_id = ?`,
    [Number(attemptId), user.userId]
  );
  if (!attempts[0] || attempts[0].status !== 'In Progress') {
    return res.status(400).json({ error: 'Attempt is not in progress.' });
  }

  const pool = getPool();
  await pool.execute(
    `INSERT INTO exam_answers (attempt_id, question_id, selected_option)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE selected_option = VALUES(selected_option)`,
    [Number(attemptId), Number(questionId), selectedOption || null]
  );

  res.json({ success: true });
}

export async function submitAttempt(req: VercelRequest, res: VercelResponse, attemptId: string) {
  const user = await requirePageAccess(req, res, 'my_exams');
  if (!user) return;

  const attempts = await query<any>(
    `SELECT id, status FROM exam_attempts WHERE id = ? AND candidate_id = ?`,
    [Number(attemptId), user.userId]
  );
  if (!attempts[0]) return res.status(404).json({ error: 'Attempt not found.' });

  const autoSubmitted = Boolean(req.body?.autoSubmitted);
  const finalized = await finalizeAttempt(Number(attemptId), autoSubmitted);
  res.json({ success: true, attempt: finalized });
}

export async function getMyResults(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'my_results');
  if (!user) return;

  const results = await query(
    `SELECT ea.id, ea.submitted_at AS exam_date, ea.status,
            ea.total_questions, ea.attempted_questions, ea.correct_answers, ea.wrong_answers,
            ea.total_marks, ea.obtained_marks, ea.percentage, ea.result_status,
            e.exam_name, e.exam_code, e.pass_marks
     FROM exam_attempts ea
     INNER JOIN exams e ON e.id = ea.exam_id
     WHERE ea.candidate_id = ? AND ea.status IN ('Submitted', 'Auto Submitted')
     ORDER BY ea.submitted_at DESC`,
    [user.userId]
  );

  res.json(results);
}
