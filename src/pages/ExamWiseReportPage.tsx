import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiFetch, downloadCsv } from '../lib/api';

export const ExamWiseReportPage: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalAttempts: 0, passCount: 0, failCount: 0, averageMarks: 0, highestMarks: 0 });

  const [examId, setExamId] = useState('');
  const [examDate, setExamDate] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [resultStatus, setResultStatus] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const qs = new URLSearchParams({
        ...(examId ? { examId } : {}),
        ...(examDate ? { examDate } : {}),
        ...(candidateName ? { candidateName } : {}),
        ...(resultStatus ? { resultStatus } : {}),
      });
      const res = await apiFetch(`/reports/exam-wise?${qs.toString()}`);
      setRows(res.rows || []);
      setExams(res.exams || []);
      setStats(res.stats || { totalAttempts: 0, passCount: 0, failCount: 0, averageMarks: 0, highestMarks: 0 });
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [examId, examDate, candidateName, resultStatus]);

  const handleExportCsv = () => {
    downloadCsv(
      'exam-wise-report.csv',
      ['S.No', 'Candidate ID', 'Candidate Name', 'Email', 'Mobile', 'Exam Name', 'Exam Date', 'Total Marks', 'Obtained Marks', 'Percentage', 'Result Status'],
      rows.map((r, i) => [
        i + 1,
        r.candidate_code,
        r.candidate_name,
        r.email,
        r.mobile,
        r.exam_name,
        r.exam_date ? new Date(r.exam_date).toLocaleString() : '',
        r.total_marks,
        r.obtained_marks,
        `${r.percentage}%`,
        r.result_status,
      ])
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Wise Report</h1>
          <p className="page-subtitle">Analyze candidate performance, pass/fail statistics, and export reports</p>
        </div>
        <div className="no-print" style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
            <Download size={16} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={16} /> Print Report
          </button>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Evaluated</div>
            <div className="stat-value">{stats.totalAttempts}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Pass / Fail</div>
            <div className="stat-value" style={{ fontSize: 22 }}>
              <span style={{ color: 'var(--success)' }}>{stats.passCount}</span> /{' '}
              <span style={{ color: 'var(--danger)' }}>{stats.failCount}</span>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Average Marks</div>
            <div className="stat-value">{stats.averageMarks}</div>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Highest Marks</div>
            <div className="stat-value">{stats.highestMarks}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar no-print">
          <select className="form-control" value={examId} onChange={(e) => setExamId(e.target.value)}>
            <option value="">All Exams</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.exam_name}</option>
            ))}
          </select>
          <input type="date" className="form-control" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
          <input
            className="form-control"
            placeholder="Filter by candidate name..."
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
          />
          <select className="form-control" value={resultStatus} onChange={(e) => setResultStatus(e.target.value)}>
            <option value="">All Results</option>
            <option value="Pass">Pass</option>
            <option value="Fail">Fail</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Candidate ID</th>
                <th>Candidate Name</th>
                <th>Email</th>
                <th>Mobile</th>
                <th>Exam Name</th>
                <th>Exam Date</th>
                <th>Total Marks</th>
                <th>Obtained Marks</th>
                <th>Percentage</th>
                <th>Result Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={11} style={{ color: 'var(--text-muted)' }}>No exam report records found.</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={r.id}>
                    <td>{i + 1}</td>
                    <td><code>{r.candidate_code}</code></td>
                    <td style={{ fontWeight: 600 }}>{r.candidate_name}</td>
                    <td>{r.email}</td>
                    <td>{r.mobile}</td>
                    <td>{r.exam_name}</td>
                    <td>{r.exam_date ? new Date(r.exam_date).toLocaleDateString() : '-'}</td>
                    <td>{r.total_marks}</td>
                    <td style={{ fontWeight: 700 }}>{r.obtained_marks}</td>
                    <td>{r.percentage}%</td>
                    <td>
                      <span className={`badge ${r.result_status === 'Pass' ? 'badge-success' : 'badge-danger'}`}>
                        {r.result_status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
