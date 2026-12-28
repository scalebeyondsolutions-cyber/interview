import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db/pool.js';
import { requirePageAccess } from '../lib/auth.js';

export async function getExamWiseReport(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'exam_wise_report');
  if (!user) return;

  const url = new URL(req.url || '/', 'http://localhost');
  const examId = url.searchParams.get('examId');
  const examDate = url.searchParams.get('examDate');
  const candidateName = (url.searchParams.get('candidateName') || '').trim();
  const resultStatus = (url.searchParams.get('resultStatus') || '').trim();

  const where: string[] = [`ea.status IN ('Submitted', 'Auto Submitted')`];
  const params: any[] = [];

  if (examId) {
    where.push(`ea.exam_id = ?`);
    params.push(Number(examId));
  }
  if (examDate) {
    where.push(`DATE(ea.submitted_at) = ?`);
    params.push(examDate);
  }
  if (candidateName) {
    where.push(`(c.candidate_name LIKE ? OR c.candidate_code LIKE ?)`);
    const like = `%${candidateName}%`;
    params.push(like, like);
  }
  if (resultStatus) {
    where.push(`ea.result_status = ?`);
    params.push(resultStatus);
  }

  const rows = await query<any>(
    `SELECT ea.id, c.candidate_code, c.candidate_name, c.email, c.mobile,
            e.id AS exam_id, e.exam_name, e.exam_code,
            ea.submitted_at AS exam_date, ea.total_marks, ea.obtained_marks,
            ea.percentage, ea.result_status
     FROM exam_attempts ea
     INNER JOIN candidates c ON c.id = ea.candidate_id
     INNER JOIN exams e ON e.id = ea.exam_id
     WHERE ${where.join(' AND ')}
     ORDER BY ea.submitted_at DESC`,
    params
  );

  const totalAttempts = rows.length;
  const passCount = rows.filter((r) => r.result_status === 'Pass').length;
  const failCount = rows.filter((r) => r.result_status === 'Fail').length;
  const marksList = rows.map((r) => Number(r.obtained_marks || 0));
  const averageMarks =
    totalAttempts > 0
      ? Number((marksList.reduce((a, b) => a + b, 0) / totalAttempts).toFixed(2))
      : 0;
  const highestMarks = totalAttempts > 0 ? Math.max(...marksList) : 0;

  const exams = await query(`SELECT id, exam_name, exam_code FROM exams ORDER BY exam_name ASC`);

  res.json({
    rows,
    exams,
    stats: {
      totalAttempts,
      passCount,
      failCount,
      averageMarks,
      highestMarks,
    },
  });
}
