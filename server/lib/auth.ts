import jwt from 'jsonwebtoken';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../../db/pool.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-exam-app-secret-change-in-production';

export interface AuthPayload {
  userId: number;
  username: string;
  fullName: string;
  roleId: number;
  roleName: string;
  userType: 'staff' | 'candidate';
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
}

export function verifyAuth(req: VercelRequest): AuthPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  try {
    return jwt.verify(token, JWT_SECRET) as AuthPayload;
  } catch {
    return null;
  }
}

export function requireAuth(req: VercelRequest, res: VercelResponse): AuthPayload | null {
  const user = verifyAuth(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized. Please log in.' });
    return null;
  }
  return user;
}

export async function getRolePages(roleId: number) {
  return query<{
    id: number;
    page_key: string;
    page_name: string;
    menu_group: string;
    route_path: string;
    sequence_order: number;
  }>(
    `SELECT p.id, p.page_key, p.page_name, p.menu_group, p.route_path, p.sequence_order
     FROM pages p
     INNER JOIN role_pages rp ON rp.page_id = p.id
     WHERE rp.role_id = ?
     ORDER BY p.sequence_order ASC`,
    [roleId]
  );
}

export async function requirePageAccess(
  req: VercelRequest,
  res: VercelResponse,
  pageKey: string
): Promise<AuthPayload | null> {
  const user = requireAuth(req, res);
  if (!user) return null;

  const rows = await query<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt
     FROM role_pages rp
     INNER JOIN pages p ON p.id = rp.page_id
     WHERE rp.role_id = ? AND p.page_key = ?`,
    [user.roleId, pageKey]
  );

  if (!rows[0] || Number(rows[0].cnt) === 0) {
    res.status(403).json({ error: 'Forbidden: You do not have access to this page.' });
    return null;
  }
  return user;
}
