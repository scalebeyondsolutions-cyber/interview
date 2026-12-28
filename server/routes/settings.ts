import type { VercelRequest, VercelResponse } from '@vercel/node';
import bcrypt from 'bcryptjs';
import { getPool, query } from '../../db/pool.js';
import { requireAuth, requirePageAccess } from '../lib/auth.js';

// ROLES
export async function listRoles(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'roles');
  if (!user) return;

  const roles = await query(
    `SELECT r.id, r.name, r.description, r.is_active, r.created_at,
            COUNT(DISTINCT u.id) AS user_count,
            COUNT(DISTINCT rp.page_id) AS page_count
     FROM roles r
     LEFT JOIN users u ON u.role_id = r.id
     LEFT JOIN role_pages rp ON rp.role_id = r.id
     GROUP BY r.id
     ORDER BY r.id ASC`
  );
  res.json(roles);
}

export async function createRole(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'roles');
  if (!user) return;

  const { name, description, is_active = 1 } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Role name is required.' });
  }
  const pool = getPool();
  const [result]: any = await pool.execute(
    `INSERT INTO roles (name, description, is_active) VALUES (?, ?, ?)`,
    [String(name).trim(), description || null, is_active ? 1 : 0]
  );
  res.status(201).json({ id: result.insertId, name: String(name).trim(), description, is_active: is_active ? 1 : 0 });
}

export async function updateRole(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'roles');
  if (!user) return;

  const { name, description, is_active } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Role name is required.' });
  }
  const pool = getPool();
  await pool.execute(
    `UPDATE roles SET name = ?, description = ?, is_active = ? WHERE id = ?`,
    [String(name).trim(), description || null, is_active ? 1 : 0, Number(id)]
  );
  res.json({ success: true });
}

export async function getRolePagesHandler(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'roles');
  if (!user) return;

  const roleRows = await query(`SELECT id, name, description FROM roles WHERE id = ?`, [Number(id)]);
  if (!roleRows[0]) return res.status(404).json({ error: 'Role not found.' });

  const allPages = await query(`SELECT id, page_key, page_name, menu_group, route_path, sequence_order FROM pages ORDER BY sequence_order ASC`);
  const assigned = await query<{ page_id: number }>(`SELECT page_id FROM role_pages WHERE role_id = ?`, [Number(id)]);
  const selectedPageIds = assigned.map((r) => r.page_id);

  res.json({ role: roleRows[0], pages: allPages, selectedPageIds });
}

export async function updateRolePagesHandler(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'roles');
  if (!user) return;

  const { pageIds } = req.body || {};
  if (!Array.isArray(pageIds)) {
    return res.status(400).json({ error: 'pageIds array is required.' });
  }

  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(`DELETE FROM role_pages WHERE role_id = ?`, [Number(id)]);
    for (const pid of pageIds) {
      await conn.execute(`INSERT IGNORE INTO role_pages (role_id, page_id) VALUES (?, ?)`, [Number(id), Number(pid)]);
    }
    await conn.commit();
    res.json({ success: true });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// USERS
export async function listUsers(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'users');
  if (!user) return;

  const rows = await query(
    `SELECT u.id, u.username, u.full_name, u.email, u.role_id, r.name AS role_name, u.is_active, u.created_at
     FROM users u
     INNER JOIN roles r ON r.id = u.role_id
     ORDER BY u.id ASC`
  );
  const roles = await query(`SELECT id, name FROM roles WHERE is_active = 1 ORDER BY name ASC`);
  res.json({ users: rows, roles });
}

export async function createUser(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'users');
  if (!user) return;

  const { username, password, full_name, email, role_id, is_active = 1 } = req.body || {};
  if (!username || !password || !full_name || !role_id) {
    return res.status(400).json({ error: 'Username, password, full name, and role are required.' });
  }

  const hash = await bcrypt.hash(password, 10);
  const pool = getPool();
  const [result]: any = await pool.execute(
    `INSERT INTO users (username, password_hash, full_name, email, role_id, is_active) VALUES (?, ?, ?, ?, ?, ?)`,
    [String(username).trim(), hash, String(full_name).trim(), email || null, Number(role_id), is_active ? 1 : 0]
  );
  res.status(201).json({ id: result.insertId });
}

export async function updateUser(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'users');
  if (!user) return;

  const { username, password, full_name, email, role_id, is_active } = req.body || {};
  if (!username || !full_name || !role_id) {
    return res.status(400).json({ error: 'Username, full name, and role are required.' });
  }

  const pool = getPool();
  if (password && String(password).trim()) {
    const hash = await bcrypt.hash(String(password), 10);
    await pool.execute(
      `UPDATE users SET username = ?, password_hash = ?, full_name = ?, email = ?, role_id = ?, is_active = ? WHERE id = ?`,
      [String(username).trim(), hash, String(full_name).trim(), email || null, Number(role_id), is_active ? 1 : 0, Number(id)]
    );
  } else {
    await pool.execute(
      `UPDATE users SET username = ?, full_name = ?, email = ?, role_id = ?, is_active = ? WHERE id = ?`,
      [String(username).trim(), String(full_name).trim(), email || null, Number(role_id), is_active ? 1 : 0, Number(id)]
    );
  }
  res.json({ success: true });
}

// MASTER DATA
export async function listMasterData(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'master_data');
  if (!user) return;

  const rows = await query(
    `SELECT md.id, md.code, md.name, md.description, md.is_active, md.created_at,
            COUNT(mdv.id) AS value_count
     FROM master_data md
     LEFT JOIN master_data_values mdv ON mdv.master_data_id = md.id
     GROUP BY md.id
     ORDER BY md.id ASC`
  );
  res.json(rows);
}

export async function createMasterData(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'master_data');
  if (!user) return;

  const { code, name, description, is_active = 1 } = req.body || {};
  if (!code || !name) {
    return res.status(400).json({ error: 'Code and Master Data name are required.' });
  }

  const pool = getPool();
  const [result]: any = await pool.execute(
    `INSERT INTO master_data (code, name, description, is_active) VALUES (?, ?, ?, ?)`,
    [String(code).trim().toUpperCase(), String(name).trim(), description || null, is_active ? 1 : 0]
  );
  res.status(201).json({ id: result.insertId });
}

export async function updateMasterData(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'master_data');
  if (!user) return;

  const { code, name, description, is_active } = req.body || {};
  if (!code || !name) {
    return res.status(400).json({ error: 'Code and Master Data name are required.' });
  }

  const pool = getPool();
  await pool.execute(
    `UPDATE master_data SET code = ?, name = ?, description = ?, is_active = ? WHERE id = ?`,
    [String(code).trim().toUpperCase(), String(name).trim(), description || null, is_active ? 1 : 0, Number(id)]
  );
  res.json({ success: true });
}

export async function listMasterDataValues(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'master_data');
  if (!user) return;

  const values = await query(
    `SELECT id, master_data_id, value_code, value_name, sequence_order, is_active
     FROM master_data_values
     WHERE master_data_id = ?
     ORDER BY sequence_order ASC, id ASC`,
    [Number(id)]
  );
  res.json(values);
}

export async function getMasterDataByCode(req: VercelRequest, res: VercelResponse, code: string) {
  const user = requireAuth(req, res);
  if (!user) return;

  const values = await query(
    `SELECT mdv.id, mdv.value_code, mdv.value_name, mdv.sequence_order
     FROM master_data_values mdv
     INNER JOIN master_data md ON md.id = mdv.master_data_id
     WHERE md.code = ? AND md.is_active = 1 AND mdv.is_active = 1
     ORDER BY mdv.sequence_order ASC, mdv.id ASC`,
    [code.toUpperCase()]
  );
  res.json(values);
}

export async function createMasterDataValue(req: VercelRequest, res: VercelResponse, id: string) {
  const user = await requirePageAccess(req, res, 'master_data');
  if (!user) return;

  const { value_code, value_name, sequence_order = 1, is_active = 1 } = req.body || {};
  if (!value_code || !value_name) {
    return res.status(400).json({ error: 'Value code and value name are required.' });
  }

  const pool = getPool();
  const [result]: any = await pool.execute(
    `INSERT INTO master_data_values (master_data_id, value_code, value_name, sequence_order, is_active)
     VALUES (?, ?, ?, ?, ?)`,
    [Number(id), String(value_code).trim().toUpperCase(), String(value_name).trim(), Number(sequence_order), is_active ? 1 : 0]
  );
  res.status(201).json({ id: result.insertId });
}

export async function updateMasterDataValue(req: VercelRequest, res: VercelResponse, valueId: string) {
  const user = await requirePageAccess(req, res, 'master_data');
  if (!user) return;

  const { value_code, value_name, sequence_order = 1, is_active = 1 } = req.body || {};
  if (!value_code || !value_name) {
    return res.status(400).json({ error: 'Value code and value name are required.' });
  }

  const pool = getPool();
  await pool.execute(
    `UPDATE master_data_values SET value_code = ?, value_name = ?, sequence_order = ?, is_active = ? WHERE id = ?`,
    [String(value_code).trim().toUpperCase(), String(value_name).trim(), Number(sequence_order), is_active ? 1 : 0, Number(valueId)]
  );
  res.json({ success: true });
}

export async function deleteMasterDataValue(req: VercelRequest, res: VercelResponse, valueId: string) {
  const user = await requirePageAccess(req, res, 'master_data');
  if (!user) return;

  const pool = getPool();
  await pool.execute(`DELETE FROM master_data_values WHERE id = ?`, [Number(valueId)]);
  res.json({ success: true });
}

// APP SETTINGS
export async function getAppSettings(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'app_settings');
  if (!user) return;

  const rows = await query(`SELECT * FROM app_settings WHERE id = 1`);
  res.json(rows[0] || {});
}

export async function updateAppSettings(req: VercelRequest, res: VercelResponse) {
  const user = await requirePageAccess(req, res, 'app_settings');
  if (!user) return;

  const {
    company_name,
    description,
    address,
    city,
    pincode,
    gst_no,
    msme_no,
    logo_url,
    email_id,
    email_password,
    whatsapp_config_url,
    instagram_url,
  } = req.body || {};

  if (!company_name || !String(company_name).trim()) {
    return res.status(400).json({ error: 'Company name is required.' });
  }

  const pool = getPool();
  await pool.execute(
    `INSERT INTO app_settings (id, company_name, description, address, city, pincode, gst_no, msme_no, logo_url, email_id, email_password, whatsapp_config_url, instagram_url)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       company_name = VALUES(company_name),
       description = VALUES(description),
       address = VALUES(address),
       city = VALUES(city),
       pincode = VALUES(pincode),
       gst_no = VALUES(gst_no),
       msme_no = VALUES(msme_no),
       logo_url = VALUES(logo_url),
       email_id = VALUES(email_id),
       email_password = VALUES(email_password),
       whatsapp_config_url = VALUES(whatsapp_config_url),
       instagram_url = VALUES(instagram_url)`,
    [
      String(company_name).trim(),
      description || null,
      address || null,
      city || null,
      pincode || null,
      gst_no || null,
      msme_no || null,
      logo_url || null,
      email_id || null,
      email_password || null,
      whatsapp_config_url || null,
      instagram_url || null,
    ]
  );

  res.json({ success: true });
}
