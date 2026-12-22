import { query } from '../_lib/db.js';
import { requireAuth } from '../_lib/auth.js';
import { readJsonBody, sendJson, handleApiError } from '../_lib/http.js';
import { serializeInterview, validateInterviewInput } from '../_lib/interviews.js';

function getInterviewId(req) {
  if (req.query?.id) return Number(req.query.id);
  const url = new URL(req.url || '', 'http://localhost');
  const match = url.pathname.match(/\/api\/interviews\/(\d+)/);
  return match ? Number(match[1]) : NaN;
}

export default async function handler(req, res) {
  try {
    const user = await requireAuth(req, res);
    if (!user) return;

    const id = getInterviewId(req);
    if (!Number.isInteger(id) || id <= 0) {
      return sendJson(res, 400, { error: 'Invalid interview ID.' });
    }

    if (req.method === 'GET') {
      const [rows] = await query(
        'SELECT * FROM interviews WHERE id = ? AND user_id = ? LIMIT 1',
        [id, user.id]
      );
      if (rows.length === 0) {
        return sendJson(res, 404, { error: 'Interview not found.' });
      }
      return sendJson(res, 200, { interview: serializeInterview(rows[0]) });
    }

    if (req.method === 'PATCH' || req.method === 'PUT') {
      const body = await readJsonBody(req);
      const { data, errors } = validateInterviewInput(body, { partial: true });
      if (errors.length > 0) {
        return sendJson(res, 400, { error: errors[0], details: errors });
      }

      const entries = Object.entries(data);
      if (entries.length === 0) {
        return sendJson(res, 400, { error: 'No fields provided to update.' });
      }

      const setClause = entries.map(([key]) => `${key} = ?`).join(', ');
      const values = entries.map(([, val]) => val);

      const [result] = await query(
        `UPDATE interviews SET ${setClause} WHERE id = ? AND user_id = ?`,
        [...values, id, user.id]
      );
      if (result.affectedRows === 0) {
        return sendJson(res, 404, { error: 'Interview not found.' });
      }

      const [rows] = await query(
        'SELECT * FROM interviews WHERE id = ? AND user_id = ? LIMIT 1',
        [id, user.id]
      );
      return sendJson(res, 200, { interview: serializeInterview(rows[0]) });
    }

    if (req.method === 'DELETE') {
      const [result] = await query(
        'DELETE FROM interviews WHERE id = ? AND user_id = ?',
        [id, user.id]
      );
      if (result.affectedRows === 0) {
        return sendJson(res, 404, { error: 'Interview not found.' });
      }
      return sendJson(res, 200, { ok: true, id });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return handleApiError(res, err, 'Failed to update interview.');
  }
}
