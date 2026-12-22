import { query } from '../_lib/db.js';
import { requireAuth } from '../_lib/auth.js';
import { readJsonBody, sendJson, handleApiError } from '../_lib/http.js';
import {
  ALLOWED_STATUSES,
  serializeInterview,
  validateInterviewInput,
} from '../_lib/interviews.js';

export default async function handler(req, res) {
  try {
    const user = await requireAuth(req, res);
    if (!user) return;

    if (req.method === 'GET') {
      const url = new URL(req.url || '/api/interviews', 'http://localhost');
      const status = String(req.query?.status ?? url.searchParams.get('status') ?? '').trim();
      const search = String(req.query?.search ?? url.searchParams.get('search') ?? '').trim();

      const where = ['user_id = ?'];
      const params = [user.id];

      if (status && status !== 'all' && ALLOWED_STATUSES.includes(status)) {
        where.push('status = ?');
        params.push(status);
      }

      if (search) {
        where.push(
          '(candidate_name LIKE ? OR role_title LIKE ? OR company_or_team LIKE ? OR round_name LIKE ? OR interviewer_name LIKE ?)'
        );
        const like = `%${search}%`;
        params.push(like, like, like, like, like);
      }

      const [rows] = await query(
        `SELECT * FROM interviews
         WHERE ${where.join(' AND ')}
         ORDER BY scheduled_at DESC, id DESC`,
        params
      );

      const [statsRows] = await query(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) AS scheduled,
           SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
           SUM(CASE WHEN status = 'passed' THEN 1 ELSE 0 END) AS passed,
           SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
           AVG(score) AS avg_score
         FROM interviews
         WHERE user_id = ?`,
        [user.id]
      );

      const rawStats = statsRows[0] || {};
      const stats = {
        total: Number(rawStats.total || 0),
        scheduled: Number(rawStats.scheduled || 0),
        inProgress: Number(rawStats.in_progress || 0),
        completed: Number(rawStats.completed || 0),
        passed: Number(rawStats.passed || 0),
        rejected: Number(rawStats.rejected || 0),
        avgScore: rawStats.avg_score !== null && rawStats.avg_score !== undefined
          ? Math.round(Number(rawStats.avg_score))
          : null,
      };

      return sendJson(res, 200, {
        interviews: rows.map(serializeInterview),
        stats,
      });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const { data, errors } = validateInterviewInput(body, { partial: false });
      if (errors.length > 0) {
        return sendJson(res, 400, { error: errors[0], details: errors });
      }

      const [result] = await query(
        `INSERT INTO interviews (
          user_id, candidate_name, candidate_email, role_title, company_or_team,
          round_name, interviewer_name, scheduled_at, duration_minutes, status,
          score, meeting_link, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          data.candidate_name,
          data.candidate_email,
          data.role_title,
          data.company_or_team,
          data.round_name,
          data.interviewer_name || user.name,
          data.scheduled_at,
          data.duration_minutes,
          data.status,
          data.score,
          data.meeting_link,
          data.notes,
        ]
      );

      const [created] = await query(
        'SELECT * FROM interviews WHERE id = ? AND user_id = ? LIMIT 1',
        [result.insertId, user.id]
      );

      return sendJson(res, 201, { interview: serializeInterview(created[0]) });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return handleApiError(res, err, 'Failed to process interview request.');
  }
}
