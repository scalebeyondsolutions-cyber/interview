import { getAuthenticatedUser } from '../_lib/auth.js';
import { sendJson, handleApiError } from '../_lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return sendJson(res, 401, { error: 'Not authenticated.' });
    }
    return sendJson(res, 200, { user });
  } catch (err) {
    return handleApiError(res, err, 'Could not verify session.');
  }
}
