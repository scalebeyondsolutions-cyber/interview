import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  HelpCircle,
  UserCheck,
} from 'lucide-react';
import { apiFetch } from '../lib/api';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/dashboard')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert-error">{error}</div>;
  if (!data) return <div className="card">Loading dashboard...</div>;

  const s = data.summary || {};
  const cards = [
    { label: 'Total Questions', value: s.totalQuestions, color: '#2563eb', bg: '#eff6ff', icon: <HelpCircle size={22} /> },
    { label: 'Total Exams', value: s.totalExams, color: '#7c3aed', bg: '#f5f3ff', icon: <ClipboardList size={22} /> },
    { label: 'Total Candidates', value: s.totalCandidates, color: '#0284c7', bg: '#e0f2fe', icon: <GraduationCap size={22} /> },
    { label: 'Assigned Exams', value: s.assignedExams, color: '#0d9488', bg: '#ccfbf1', icon: <UserCheck size={22} /> },
    { label: 'Completed Exams', value: s.completedExams, color: '#16a34a', bg: '#dcfce7', icon: <CheckCircle2 size={22} /> },
    { label: 'Pending Exams', value: s.pendingExams, color: '#d97706', bg: '#fef3c7', icon: <Clock size={22} /> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">Overview of questions, examinations, candidates, and assessment activity</p>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((c) => (
          <div key={c.label} className="stat-card">
            <div>
              <div className="stat-label">{c.label}</div>
              <div className="stat-value">{c.value ?? 0}</div>
            </div>
            <div className="stat-icon" style={{ background: c.bg, color: c.color }}>
              {c.icon}
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Recent Candidates</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>College</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(data.recentCandidates || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: 'var(--text-muted)' }}>No candidates registered yet.</td>
                  </tr>
                ) : (
                  data.recentCandidates.map((c: any) => (
                    <tr key={c.id}>
                      <td><code>{c.candidate_code}</code></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.candidate_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.email}</div>
                      </td>
                      <td>{c.college_name || '-'}</td>
                      <td>
                        <span className={`badge ${c.status === 'Active' ? 'badge-success' : 'badge-neutral'}`}>
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Recent Exam Activities</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Exam</th>
                  <th>Status</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {(data.recentActivities || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: 'var(--text-muted)' }}>No exam activities yet.</td>
                  </tr>
                ) : (
                  data.recentActivities.map((a: any, idx: number) => (
                    <tr key={idx}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{a.candidate_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{a.candidate_code}</div>
                      </td>
                      <td>{a.exam_name}</td>
                      <td>
                        <span
                          className={`badge ${
                            a.status === 'Completed'
                              ? 'badge-success'
                              : a.status === 'Started'
                              ? 'badge-warning'
                              : 'badge-info'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td>
                        {a.result_status ? (
                          <span className={`badge ${a.result_status === 'Pass' ? 'badge-success' : 'badge-danger'}`}>
                            {a.result_status} ({a.obtained_marks}/{a.total_marks})
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>-</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
