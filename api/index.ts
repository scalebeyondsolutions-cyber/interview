import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getPool } from '../db/pool.js';
import { initializeDatabase } from '../db/init.js';
import { getRoutePath, matchRoute } from '../server/lib/http.js';
import { handleLogin, handleMe, handlePublicSettings } from '../server/routes/auth.js';
import { getDashboard } from '../server/routes/dashboard.js';
import {
  listRoles,
  createRole,
  updateRole,
  getRolePagesHandler,
  updateRolePagesHandler,
  listUsers,
  createUser,
  updateUser,
  listMasterData,
  createMasterData,
  updateMasterData,
  listMasterDataValues,
  getMasterDataByCode,
  createMasterDataValue,
  updateMasterDataValue,
  deleteMasterDataValue,
  getAppSettings,
  updateAppSettings,
} from '../server/routes/settings.js';
import {
  listQuestions,
  createQuestion,
  bulkCreateQuestions,
  updateQuestion,
  deleteQuestion,
} from '../server/routes/questions.js';
import {
  listExams,
  getExam,
  createExam,
  updateExam,
  deleteExam,
} from '../server/routes/exams.js';
import {
  listCandidates,
  createCandidate,
  bulkCreateCandidates,
  updateCandidate,
  deleteCandidate,
} from '../server/routes/candidates.js';
import {
  listCandidateExamMaps,
  createCandidateExamMaps,
  updateCandidateExamMap,
  deleteCandidateExamMap,
} from '../server/routes/candidateExamMap.js';
import {
  getMyExams,
  startOrResumeExam,
  getAttemptState,
  saveAttemptAnswer,
  submitAttempt,
  getMyResults,
} from '../server/routes/portal.js';
import { getExamWiseReport } from '../server/routes/reports.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const method = (req.method || 'GET').toUpperCase();
  const route = getRoutePath(req);

  try {
    // Health & Setup
    if (method === 'GET' && route === '/health') {
      const pool = getPool();
      await pool.execute('SELECT 1');
      return res.json({ status: 'ok' });
    }
    if (method === 'POST' && route === '/setup') {
      await initializeDatabase();
      return res.json({ success: true, message: 'Database schema and seed data initialized.' });
    }

    // Auth & Public
    if (method === 'GET' && route === '/public/settings') return await handlePublicSettings(req, res);
    if (method === 'POST' && route === '/auth/login') return await handleLogin(req, res);
    if (method === 'GET' && route === '/auth/me') return await handleMe(req, res);

    // Dashboard
    if (method === 'GET' && route === '/dashboard') return await getDashboard(req, res);

    // Roles
    if (method === 'GET' && route === '/roles') return await listRoles(req, res);
    if (method === 'POST' && route === '/roles') return await createRole(req, res);
    let m = matchRoute('/roles/:id', route);
    if (m && method === 'PUT') return await updateRole(req, res, m.id);
    m = matchRoute('/roles/:id/pages', route);
    if (m && method === 'GET') return await getRolePagesHandler(req, res, m.id);
    if (m && method === 'PUT') return await updateRolePagesHandler(req, res, m.id);

    // Users
    if (method === 'GET' && route === '/users') return await listUsers(req, res);
    if (method === 'POST' && route === '/users') return await createUser(req, res);
    m = matchRoute('/users/:id', route);
    if (m && method === 'PUT') return await updateUser(req, res, m.id);

    // Master Data
    if (method === 'GET' && route === '/master-data') return await listMasterData(req, res);
    if (method === 'POST' && route === '/master-data') return await createMasterData(req, res);
    m = matchRoute('/master-data/by-code/:code', route);
    if (m && method === 'GET') return await getMasterDataByCode(req, res, m.code);
    m = matchRoute('/master-data/:id', route);
    if (m && method === 'PUT') return await updateMasterData(req, res, m.id);
    m = matchRoute('/master-data/:id/values', route);
    if (m && method === 'GET') return await listMasterDataValues(req, res, m.id);
    if (m && method === 'POST') return await createMasterDataValue(req, res, m.id);
    m = matchRoute('/master-data/values/:valueId', route);
    if (m && method === 'PUT') return await updateMasterDataValue(req, res, m.valueId);
    if (m && method === 'DELETE') return await deleteMasterDataValue(req, res, m.valueId);

    // App Settings
    if (method === 'GET' && route === '/app-settings') return await getAppSettings(req, res);
    if (method === 'PUT' && route === '/app-settings') return await updateAppSettings(req, res);

    // Questions
    if (method === 'GET' && route === '/questions') return await listQuestions(req, res);
    if (method === 'POST' && route === '/questions') return await createQuestion(req, res);
    if (method === 'POST' && route === '/questions/bulk') return await bulkCreateQuestions(req, res);
    m = matchRoute('/questions/:id', route);
    if (m && method === 'PUT') return await updateQuestion(req, res, m.id);
    if (m && method === 'DELETE') return await deleteQuestion(req, res, m.id);

    // Exams
    if (method === 'GET' && route === '/exams') return await listExams(req, res);
    if (method === 'POST' && route === '/exams') return await createExam(req, res);
    m = matchRoute('/exams/:id', route);
    if (m && method === 'GET') return await getExam(req, res, m.id);
    if (m && method === 'PUT') return await updateExam(req, res, m.id);
    if (m && method === 'DELETE') return await deleteExam(req, res, m.id);

    // Candidates
    if (method === 'GET' && route === '/candidates') return await listCandidates(req, res);
    if (method === 'POST' && route === '/candidates') return await createCandidate(req, res);
    if (method === 'POST' && route === '/candidates/bulk') return await bulkCreateCandidates(req, res);
    m = matchRoute('/candidates/:id', route);
    if (m && method === 'PUT') return await updateCandidate(req, res, m.id);
    if (m && method === 'DELETE') return await deleteCandidate(req, res, m.id);

    // Candidate Exam Map
    if (method === 'GET' && route === '/candidate-exam-map') return await listCandidateExamMaps(req, res);
    if (method === 'POST' && route === '/candidate-exam-map') return await createCandidateExamMaps(req, res);
    m = matchRoute('/candidate-exam-map/:id', route);
    if (m && method === 'PUT') return await updateCandidateExamMap(req, res, m.id);
    if (m && method === 'DELETE') return await deleteCandidateExamMap(req, res, m.id);

    // Candidate Portal
    if (method === 'GET' && route === '/portal/my-exams') return await getMyExams(req, res);
    if (method === 'GET' && route === '/portal/my-results') return await getMyResults(req, res);
    m = matchRoute('/portal/exams/:mapId/start', route);
    if (m && method === 'POST') return await startOrResumeExam(req, res, m.mapId);
    m = matchRoute('/portal/attempts/:attemptId', route);
    if (m && method === 'GET') return await getAttemptState(req, res, m.attemptId);
    m = matchRoute('/portal/attempts/:attemptId/answer', route);
    if (m && method === 'POST') return await saveAttemptAnswer(req, res, m.attemptId);
    m = matchRoute('/portal/attempts/:attemptId/submit', route);
    if (m && method === 'POST') return await submitAttempt(req, res, m.attemptId);

    // Reports
    if (method === 'GET' && route === '/reports/exam-wise') return await getExamWiseReport(req, res);

    return res.status(404).json({ error: `Route not found: ${method} ${route}` });
  } catch (err: any) {
    console.error('API Error:', err);
    if (err?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A record with this unique value already exists.' });
    }
    return res.status(500).json({ error: err?.message || 'Internal server error' });
  }
}
