import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { getPool } from './pool.js';

export const DEFAULT_PAGES = [
  { page_key: 'dashboard', page_name: 'Dashboard', menu_group: 'Dashboard', route_path: '/dashboard', sequence_order: 1 },
  { page_key: 'questions', page_name: 'Question', menu_group: 'Questions', route_path: '/questions', sequence_order: 2 },
  { page_key: 'exams', page_name: 'Exams', menu_group: 'Questions', route_path: '/exams', sequence_order: 3 },
  { page_key: 'candidates', page_name: 'Candidates', menu_group: 'Candidate', route_path: '/candidates', sequence_order: 4 },
  { page_key: 'candidate_exam_map', page_name: 'Candidate Exam Map', menu_group: 'Candidate', route_path: '/candidate-exam-map', sequence_order: 5 },
  { page_key: 'my_exams', page_name: 'My Exams', menu_group: 'Candidate Portal', route_path: '/my-exams', sequence_order: 6 },
  { page_key: 'my_results', page_name: 'My Results', menu_group: 'Candidate Portal', route_path: '/my-results', sequence_order: 7 },
  { page_key: 'exam_wise_report', page_name: 'Exam Wise Report', menu_group: 'Reports', route_path: '/reports/exam-wise', sequence_order: 8 },
  { page_key: 'roles', page_name: 'Roles', menu_group: 'System Settings', route_path: '/settings/roles', sequence_order: 9 },
  { page_key: 'users', page_name: 'Users', menu_group: 'System Settings', route_path: '/settings/users', sequence_order: 10 },
  { page_key: 'master_data', page_name: 'Master Data', menu_group: 'System Settings', route_path: '/settings/master-data', sequence_order: 11 },
  { page_key: 'app_settings', page_name: 'App Settings', menu_group: 'System Settings', route_path: '/settings/app', sequence_order: 12 },
];

export const DEFAULT_MASTER_DATA = [
  {
    code: 'TITLE',
    name: 'Title',
    description: 'Salutation titles',
    values: [
      { value_code: 'MR', value_name: 'Mr.', sequence_order: 1 },
      { value_code: 'MRS', value_name: 'Mrs.', sequence_order: 2 },
      { value_code: 'MS', value_name: 'Ms.', sequence_order: 3 },
      { value_code: 'DR', value_name: 'Dr.', sequence_order: 4 },
      { value_code: 'PROF', value_name: 'Prof.', sequence_order: 5 },
    ],
  },
  {
    code: 'GENDER',
    name: 'Gender',
    description: 'Candidate and user gender options',
    values: [
      { value_code: 'MALE', value_name: 'Male', sequence_order: 1 },
      { value_code: 'FEMALE', value_name: 'Female', sequence_order: 2 },
      { value_code: 'OTHER', value_name: 'Other', sequence_order: 3 },
    ],
  },
  {
    code: 'MARITIAL_STATUS',
    name: 'Maritial Status',
    description: 'Marital status options',
    values: [
      { value_code: 'SINGLE', value_name: 'Single', sequence_order: 1 },
      { value_code: 'MARRIED', value_name: 'Married', sequence_order: 2 },
      { value_code: 'DIVORCED', value_name: 'Divorced', sequence_order: 3 },
      { value_code: 'WIDOWED', value_name: 'Widowed', sequence_order: 4 },
    ],
  },
  {
    code: 'BLOOD_GROUP',
    name: 'Blood Group',
    description: 'Blood group categories',
    values: [
      { value_code: 'A_POS', value_name: 'A+', sequence_order: 1 },
      { value_code: 'A_NEG', value_name: 'A-', sequence_order: 2 },
      { value_code: 'B_POS', value_name: 'B+', sequence_order: 3 },
      { value_code: 'B_NEG', value_name: 'B-', sequence_order: 4 },
      { value_code: 'AB_POS', value_name: 'AB+', sequence_order: 5 },
      { value_code: 'AB_NEG', value_name: 'AB-', sequence_order: 6 },
      { value_code: 'O_POS', value_name: 'O+', sequence_order: 7 },
      { value_code: 'O_NEG', value_name: 'O-', sequence_order: 8 },
    ],
  },
  {
    code: 'DESIGNATION',
    name: 'Designation',
    description: 'Staff and organization designations',
    values: [
      { value_code: 'ADMIN', value_name: 'Administrator', sequence_order: 1 },
      { value_code: 'EXAMINER', value_name: 'Examiner', sequence_order: 2 },
      { value_code: 'FACULTY', value_name: 'Faculty', sequence_order: 3 },
      { value_code: 'COORDINATOR', value_name: 'Coordinator', sequence_order: 4 },
    ],
  },
];

export async function initializeDatabase() {
  const pool = getPool();

  // Execute schema statements
  const schemaPath = path.resolve(process.cwd(), 'db', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  const statements = schemaSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'));

  for (const stmt of statements) {
    await pool.execute(stmt);
  }

  // Seed pages
  for (const p of DEFAULT_PAGES) {
    await pool.execute(
      `INSERT INTO pages (page_key, page_name, menu_group, route_path, sequence_order)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE page_name = VALUES(page_name), menu_group = VALUES(menu_group), route_path = VALUES(route_path), sequence_order = VALUES(sequence_order)`,
      [p.page_key, p.page_name, p.menu_group, p.route_path, p.sequence_order]
    );
  }

  // Seed default roles: Super Admin, Examiner, Candidate
  await pool.execute(
    `INSERT INTO roles (name, description, is_active) VALUES
     ('Super Admin', 'Full access to all system modules', 1),
     ('Examiner', 'Manage questions, exams, candidates, and reports', 1),
     ('Candidate', 'Access to Candidate Portal (My Exams & My Results)', 1)
     ON DUPLICATE KEY UPDATE description = VALUES(description)`
  );

  const [roles]: any = await pool.execute('SELECT id, name FROM roles');
  const [pages]: any = await pool.execute('SELECT id, page_key FROM pages');

  const adminRole = roles.find((r: any) => r.name === 'Super Admin');
  const examinerRole = roles.find((r: any) => r.name === 'Examiner');
  const candidateRole = roles.find((r: any) => r.name === 'Candidate');

  if (adminRole) {
    for (const pg of pages) {
      await pool.execute(
        'INSERT IGNORE INTO role_pages (role_id, page_id) VALUES (?, ?)',
        [adminRole.id, pg.id]
      );
    }
  }

  if (examinerRole) {
    const examinerKeys = ['dashboard', 'questions', 'exams', 'candidates', 'candidate_exam_map', 'exam_wise_report'];
    for (const pg of pages.filter((p: any) => examinerKeys.includes(p.page_key))) {
      await pool.execute(
        'INSERT IGNORE INTO role_pages (role_id, page_id) VALUES (?, ?)',
        [examinerRole.id, pg.id]
      );
    }
  }

  if (candidateRole) {
    const candidateKeys = ['my_exams', 'my_results'];
    for (const pg of pages.filter((p: any) => candidateKeys.includes(p.page_key))) {
      await pool.execute(
        'INSERT IGNORE INTO role_pages (role_id, page_id) VALUES (?, ?)',
        [candidateRole.id, pg.id]
      );
    }
  }

  // Seed default admin user (admin / admin123)
  if (adminRole) {
    const adminHash = await bcrypt.hash('admin123', 10);
    await pool.execute(
      `INSERT IGNORE INTO users (username, password_hash, full_name, email, role_id, is_active)
       VALUES ('admin', ?, 'System Administrator', 'admin@examportal.local', ?, 1)`,
      [adminHash, adminRole.id]
    );
  }

  // Seed default app settings
  await pool.execute(
    `INSERT IGNORE INTO app_settings (id, company_name, description, city)
     VALUES (1, 'Apex Exam Portal', 'Enterprise Online Examination & Assessment Platform', 'Bengaluru')`
  );

  // Seed default Master Data
  for (const md of DEFAULT_MASTER_DATA) {
    await pool.execute(
      `INSERT IGNORE INTO master_data (code, name, description, is_active) VALUES (?, ?, ?, 1)`,
      [md.code, md.name, md.description]
    );
    const [mdRows]: any = await pool.execute('SELECT id FROM master_data WHERE code = ?', [md.code]);
    if (mdRows.length > 0) {
      const mdId = mdRows[0].id;
      for (const val of md.values) {
        await pool.execute(
          `INSERT IGNORE INTO master_data_values (master_data_id, value_code, value_name, sequence_order, is_active)
           VALUES (?, ?, ?, ?, 1)`,
          [mdId, val.value_code, val.value_name, val.sequence_order]
        );
      }
    }
  }

  // Seed sample questions if empty
  const [qCount]: any = await pool.execute('SELECT COUNT(*) AS cnt FROM questions');
  if (qCount[0].cnt === 0) {
    const sampleQuestions = [
      ['Q-0001', 'Which hook in React is used to manage local component state?', 'MCQ', 'useEffect', 'useState', 'useRef', 'useMemo', 'B', 'React.js', 'Easy', 2, 0.5],
      ['Q-0002', 'In SQL, which clause is used to filter grouped records?', 'MCQ', 'WHERE', 'ORDER BY', 'HAVING', 'GROUP BY', 'C', 'MySQL & Databases', 'Medium', 2, 0.5],
      ['Q-0003', 'What is the default port for TiDB MySQL protocol?', 'MCQ', '3306', '4000', '5432', '27017', 'B', 'MySQL & Databases', 'Easy', 2, 0],
      ['Q-0004', 'Which HTTP status code indicates a resource was successfully created?', 'MCQ', '200', '201', '204', '400', 'B', 'Web APIs', 'Easy', 2, 0],
      ['Q-0005', 'What is the time complexity of binary search on a sorted array?', 'MCQ', 'O(n)', 'O(n log n)', 'O(log n)', 'O(1)', 'C', 'Algorithms', 'Medium', 3, 1],
    ];
    for (const q of sampleQuestions) {
      await pool.execute(
        `INSERT INTO questions (question_code, question_text, question_type, option_a, option_b, option_c, option_d, correct_answer, subject, difficulty, marks, negative_marks, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')`,
        q
      );
    }
  }

  // Seed sample candidate (candidate1 / pass123) if empty
  const [cCount]: any = await pool.execute('SELECT COUNT(*) AS cnt FROM candidates');
  if (cCount[0].cnt === 0) {
    const candHash = await bcrypt.hash('pass123', 10);
    await pool.execute(
      `INSERT INTO candidates (candidate_code, candidate_name, email, mobile, gender, qualification, college_name, department, passed_out_year, registration_date, username, password_hash, status)
       VALUES ('CND-0001', 'Aarav Sharma', 'aarav@example.com', '9876543210', 'Male', 'B.Tech', 'National Institute of Technology', 'Computer Science', 2025, CURDATE(), 'candidate1', ?, 'Active')`,
      [candHash]
    );
  }
}

// Allow running directly via `npm run db:init`
if (process.argv[1] && process.argv[1].endsWith('init.ts')) {
  initializeDatabase()
    .then(() => {
      console.log('Database initialized and seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}
