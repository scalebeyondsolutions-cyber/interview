import bcrypt from 'bcryptjs';
import { query } from '../_lib/db.js';
import { signSessionToken, setSessionCookie } from '../_lib/auth.js';
import { readJsonBody, sendJson, isValidEmail, handleApiError } from '../_lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const role = String(body.role || 'Interviewer').trim().slice(0, 40) || 'Interviewer';

    if (name.length < 2) {
      return sendJson(res, 400, { error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return sendJson(res, 400, { error: 'Password must be at least 8 characters long.' });
    }

    const [existing] = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      return sendJson(res, 409, { error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, role]
    );

    const user = {
      id: result.insertId,
      name,
      email,
      role,
    };

    const token = signSessionToken(user);
    setSessionCookie(req, res, token);

    return sendJson(res, 201, { user });
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      return sendJson(res, 409, { error: 'An account with this email already exists.' });
    }
    return handleApiError(res, err, 'Could not create your account.');
  }
}
