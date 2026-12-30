import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db/pool.js';
import { requirePageAccess } from '../lib/auth.js';

export async function getDashboard(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'dashboard');
  if (!user) return;

  const [qCnt] = await query<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM questions`);
  const [eCnt] = await query<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM exams`);
  const [cCnt] = await query<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM candidates`);
  const [aCnt] = await query<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM candidate_exam_map`);
  const [compCnt] = await query<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM candidate_exam_map WHERE status = 'Completed'`
  );
  const [pendCnt] = await query<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM candidate_exam_map WHERE status IN ('Assigned', 'Started')`
  );

  const recentCandidates = await query(
    `SELECT id, candidate_code, candidate_name, email, mobile, college_name, registration_date, status
     FROM candidates
     ORDER BY id DESC LIMIT 10`
  );

  const recentActivities = await query(
    `SELECT cem.id, c.candidate_name, c.candidate_code, e.exam_name, e.exam_code,
            cem.status, cem.assignment_date,
            ea.obtained_marks, ea.total_marks, ea.result_status, ea.submitted_at
     FROM candidate_exam_map cem
     INNER JOIN candidates c ON c.id = cem.candidate_id
     INNER JOIN exams e ON e.id = cem.exam_id
     LEFT JOIN exam_attempts ea ON ea.map_id = cem.id
     ORDER BY COALESCE(ea.submitted_at, cem.assignment_date) DESC
     LIMIT 10`
  );

  res.json({
    summary: {
      totalQuestions: Number(qCnt?.cnt || 0),
      totalExams: Number(eCnt?.cnt || 0),
      totalCandidates: Number(cCnt?.cnt || 0),
      assignedExams: Number(aCnt?.cnt || 0),
      completedExams: Number(compCnt?.cnt || 0),
      pendingExams: Number(pendCnt?.cnt || 0),
    },
    recentCandidates,
    recentActivities,
  });
}
