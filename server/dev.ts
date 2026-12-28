import http from 'http';
import dotenv from 'dotenv';
import handler from '../api/index.js';

dotenv.config();

const PORT = Number(process.env.API_PORT || 3001);

const server = http.createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', async () => {
    const rawBody = Buffer.concat(chunks).toString('utf-8');
    let parsedBody: any = undefined;
    if (rawBody && req.headers['content-type']?.includes('application/json')) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        parsedBody = rawBody;
      }
    }

    const vercelReq: any = Object.assign(req, {
      body: parsedBody,
      query: {},
      cookies: {},
    });

    const vercelRes: any = Object.assign(res, {
      status(code: number) {
        res.statusCode = code;
        return vercelRes;
      },
      json(data: any) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
        return vercelRes;
      },
      send(data: any) {
        res.end(typeof data === 'string' ? data : JSON.stringify(data));
        return vercelRes;
      },
    });

    await handler(vercelReq, vercelRes);
  });
});

server.listen(PORT, () => {
  console.log(`Local API server listening on http://localhost:${PORT}`);
});
