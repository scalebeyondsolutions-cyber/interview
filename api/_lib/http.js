export function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return req.body.trim() ? JSON.parse(req.body) : {};
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function handleApiError(res, err, fallbackMessage = 'Internal server error') {
  if (err?.code === 'DB_NOT_CONFIGURED') {
    return sendJson(res, 503, {
      error: err.message,
      code: 'DB_NOT_CONFIGURED',
    });
  }
  if (err?.code === 'AUTH_NOT_CONFIGURED') {
    return sendJson(res, 500, {
      error: err.message,
      code: 'AUTH_NOT_CONFIGURED',
    });
  }
  if (err instanceof SyntaxError) {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }
  if (err?.code === 'ECONNREFUSED' || err?.code === 'ENOTFOUND' || err?.code === 'ETIMEDOUT') {
    return sendJson(res, 503, {
      error: 'Unable to reach the MySQL / TiDB database. Check your connection settings and TLS flag.',
      code: err.code,
    });
  }
  if (err?.code === 'ER_ACCESS_DENIED_ERROR') {
    return sendJson(res, 503, {
      error: 'Database authentication failed. Check DB_USER / DB_PASSWORD or DATABASE_URL.',
      code: err.code,
    });
  }
  if (err?.code === 'ER_NO_SUCH_TABLE') {
    return sendJson(res, 503, {
      error: 'Database tables are missing. Run `npm run db:init` (or execute db/schema.sql in TiDB Cloud).',
      code: err.code,
    });
  }
  console.error('[API Error]', err?.code || '', err?.message || err);
  return sendJson(res, 500, { error: fallbackMessage });
}
