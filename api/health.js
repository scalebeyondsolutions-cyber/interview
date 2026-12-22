import { isDbConfigured, query } from './_lib/db.js';
import { sendJson, handleApiError } from './_lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  if (!isDbConfigured()) {
    return sendJson(res, 503, {
      status: 'unconfigured',
      database: 'not_configured',
      message: 'Set DATABASE_URL or DB_HOST/DB_USER/DB_PASSWORD/DB_NAME in your environment.',
    });
  }

  try {
    const [rows] = await query('SELECT 1 AS ok, DATABASE() AS db_name');
    return sendJson(res, 200, {
      status: 'ok',
      database: 'connected',
      dbName: rows[0]?.db_name || null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return handleApiError(res, err, 'Database health check failed.');
  }
}
