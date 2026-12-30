import React, { useEffect, useState } from 'react';
import { apiFetch, paginateArray } from '../../lib/api';
import { Pagination } from '../../components/Pagination';

export const MyResultsPage: React.FC = () => {
  const [results, setResults] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<any[]>('/portal/my-results')
      .then(setResults)
      .catch((err) => setError(err.message));
  }, []);

  const { pagedItems: pagedResults, page: safePage, totalPages, total } = paginateArray(results, page, 25);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Results</h1>
          <p className="page-subtitle">View evaluated scores and pass/fail status for completed examinations</p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Exam Name</th>
                <th>Exam Date</th>
                <th>Total Questions</th>
                <th>Attempted</th>
                <th>Correct</th>
                <th>Wrong</th>
                <th>Total Marks</th>
                <th>Obtained Marks</th>
                <th>Percentage</th>
                <th>Result Status</th>
              </tr>
            </thead>
            <tbody>
              {pagedResults.length === 0 ? (
                <tr><td colSpan={10} style={{ color: 'var(--text-muted)' }}>No submitted exam results yet.</td></tr>
              ) : (
                pagedResults.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.exam_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.exam_code}</div>
                    </td>
                    <td>{r.exam_date ? new Date(r.exam_date).toLocaleString() : '-'}</td>
                    <td>{r.total_questions}</td>
                    <td>{r.attempted_questions}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>{r.correct_answers}</td>
                    <td style={{ color: 'var(--danger)', fontWeight: 600 }}>{r.wrong_answers}</td>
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
        <Pagination page={safePage} totalPages={totalPages} total={total} label="results" onPageChange={setPage} />
      </div>
    </div>
  );
};
