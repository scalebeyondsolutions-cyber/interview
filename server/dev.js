import 'dotenv/config';
import http from 'node:http';
import healthHandler from '../api/health.js';
import loginHandler from '../api/auth/login.js';
import registerHandler from '../api/auth/register.js';
import logoutHandler from '../api/auth/logout.js';
import meHandler from '../api/auth/me.js';
import interviewsHandler from '../api/interviews/index.js';
import interviewByIdHandler from '../api/interviews/[id].js';

const PORT = Number(process.env.API_PORT || 3001);

const staticRoutes = new Map([
  ['/api/health', healthHandler],
  ['/api/auth/login', loginHandler],
  ['/api/auth/register', registerHandler],
  ['/api/auth/logout', logoutHandler],
  ['/api/auth/me', meHandler],
  ['/api/interviews', interviewsHandler],
]);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  // Populate req.query like Vercel serverless runtime
  req.query = Object.fromEntries(url.searchParams.entries());

  let handler = staticRoutes.get(pathname);
  if (!handler) {
    const match = pathname.match(/^\/api\/interviews\/([^/]+)$/);
    if (match) {
      req.query.id = match[1];
      handler = interviewByIdHandler;
    }
  }

  if (!handler) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: `Route not found: ${pathname}` }));
    return;
  }

  try {
    await handler(req, res);
  } catch (err) {
    console.error('[Dev API Unhandled]', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Internal server error' }));
    }
  }
});

server.listen(PORT, () => {
  console.log(`Local API server listening on http://localhost:${PORT}`);
});
