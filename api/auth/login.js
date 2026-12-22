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
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!isValidEmail(email) || !password) {
      return sendJson(res, 400, { error: 'Please enter both a valid email and password.' });
    }

    const [rows] = await query(
      'SELECT id, name, email, role, password_hash FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (rows.length === 0) {
      return sendJson(res, 401, { error: 'Invalid email or password.' });
    }

    const account = rows[0];
    const valid = await bcrypt.compare(password, account.password_hash);
    if (!valid) {
      return sendJson(res, 401, { error: 'Invalid email or password.' });
    }

    const user = {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
    };

    const token = signSessionToken(user);
    setSessionCookie(req, res, token);

    return sendJson(res, 200, { user });
  } catch (err) {
    return handleApiError(res, err, 'Sign in failed. Please try again.');
  }
}
