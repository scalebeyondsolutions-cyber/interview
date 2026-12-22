import jwt from 'jsonwebtoken';
import { query } from './db.js';
import { sendJson } from './http.js';

const DEFAULT_COOKIE_NAME = 'interview_session';

function getCookieName() {
  return (process.env.AUTH_COOKIE_NAME || DEFAULT_COOKIE_NAME).trim();
}

function getJwtSecret() {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || secret.length < 16) {
    const err = new Error('JWT_SECRET is missing or too short (minimum 16 characters).');
    err.code = 'AUTH_NOT_CONFIGURED';
    throw err;
  }
  return secret;
}

function getMaxAgeSeconds() {
  const raw = (process.env.JWT_EXPIRES_IN || '7d').trim();
  const match = raw.match(/^(\d+)([smhd])$/i);
  if (!match) return 60 * 60 * 24 * 7;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return value * multipliers[unit];
}

function isSecureRequest(req) {
  const proto = req.headers['x-forwarded-proto'];
  if (proto === 'https') return true;
  if (process.env.NODE_ENV === 'production' && req.headers.host && !req.headers.host.startsWith('localhost')) {
    return true;
  }
  return false;
}

export function parseCookies(cookieHeader = '') {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

export function signSessionToken(user) {
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d').trim();
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      name: user.name,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn }
  );
}

export function setSessionCookie(req, res, token) {
  const parts = [
    `${getCookieName()}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${getMaxAgeSeconds()}`,
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req, res) {
  const parts = [
    `${getCookieName()}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function readSessionPayload(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[getCookieName()];
  if (!token) return null;

  try {
    const payload = jwt.verify(token, getJwtSecret());
    return payload;
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(req) {
  const payload = readSessionPayload(req);
  if (!payload?.sub) return null;

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId <= 0) return null;

  const [rows] = await query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  if (rows.length === 0) return null;
  return rows[0];
}

export async function requireAuth(req, res) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Authentication required. Please sign in.' });
    return null;
  }
  return user;
}
