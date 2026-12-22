import mysql from 'mysql2/promise';

const GLOBAL_POOL_KEY = '__preppulseTidbPool';

export function isDbConfigured() {
  const url = (process.env.DATABASE_URL || '').trim();
  if (url) return true;

  const host = (process.env.DB_HOST || '').trim();
  const user = (process.env.DB_USER || '').trim();
  const database = (process.env.DB_NAME || '').trim();
  return Boolean(host && user && database);
}

export function createDbConfig() {
  if (!isDbConfigured()) {
    const err = new Error(
      'Database environment variables are not configured. Set DATABASE_URL or DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME in .env (local) or Vercel Project Settings.'
    );
    err.code = 'DB_NOT_CONFIGURED';
    throw err;
  }

  const sslEnabled = (process.env.DB_SSL || 'true').toLowerCase() !== 'false';
  const rawCa = (process.env.DB_SSL_CA || '').trim();
  const ssl = sslEnabled
    ? {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true,
        ...(rawCa ? { ca: rawCa.replace(/\\n/g, '\n') } : {}),
      }
    : undefined;

  const databaseUrl = (process.env.DATABASE_URL || '').trim();
  if (databaseUrl) {
    const parsed = new URL(databaseUrl);
    return {
      host: parsed.hostname,
      port: Number(parsed.port || 4000),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, '') || process.env.DB_NAME || 'test',
      ssl,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      enableKeepAlive: true,
      connectTimeout: 10000,
    };
  }

  return {
    host: process.env.DB_HOST.trim(),
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER.trim(),
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME.trim(),
    ssl,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
    enableKeepAlive: true,
    connectTimeout: 10000,
  };
}

export function getPool() {
  if (!globalThis[GLOBAL_POOL_KEY]) {
    globalThis[GLOBAL_POOL_KEY] = mysql.createPool(createDbConfig());
  }
  return globalThis[GLOBAL_POOL_KEY];
}

export async function closePool() {
  if (globalThis[GLOBAL_POOL_KEY]) {
    await globalThis[GLOBAL_POOL_KEY].end();
    globalThis[GLOBAL_POOL_KEY] = null;
  }
}

export async function query(sql, params = []) {
  const pool = getPool();
  return pool.execute(sql, params);
}
