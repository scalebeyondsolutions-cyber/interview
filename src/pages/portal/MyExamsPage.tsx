import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Info, Play, RotateCw } from 'lucide-react';
import { apiFetch, paginateArray } from '../../lib/api';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';

export const MyExamsPage: React.FC = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [instrExam, setInstrExam] = useState<any>(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const data = await apiFetch<any[]>('/portal/my-exams');
      setExams(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleStart = async (mapId: number) => {
    setError('');
    try {
      const res = await apiFetch<{ attemptId: number }>(`/portal/exams/${mapId}/start`, {
        method: 'POST',
      });
      navigate(`/portal/exam/${res.attemptId}`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const { pagedItems: pagedExams, page: safePage, totalPages, total } = paginateArray(exams, page, 25);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Exams</h1>
          <p className="page-subtitle">View assigned examinations, read instructions, and start or continue your test</p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Exam Name</th>
                <th>Exam Code</th>
                <th>Duration</th>
                <th>Total Questions</th>
                <th>Total Marks</th>
                <th>Available Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedExams.length === 0 ? (
                <tr><td colSpan={8} style={{ color: 'var(--text-muted)' }}>No exams assigned to you yet.</td></tr>
              ) : (
                pagedExams.map((e) => {
                  const canRetake = e.allow_retake || e.attempts_used < e.attempt_limit;
                  const { pagedItems: pagedExams, page: safePage, totalPages, total } = paginateArray(exams, page, 25);

  return (
                    <tr key={e.map_id}>
                      <td style={{ fontWeight: 600 }}>{e.exam_name}</td>
                      <td><code>{e.exam_code}</code></td>
                      <td>{e.duration_minutes} mins</td>
                      <td>{e.total_questions}</td>
                      <td>{e.total_marks}</td>
                      <td style={{ fontSize: 12 }}>
                        {e.available_from ? new Date(e.available_from).toLocaleDateString() : 'Immediate'} —{' '}
                        {e.available_to ? new Date(e.available_to).toLocaleDateString() : 'Open'}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            e.map_status === 'Completed'
                              ? 'badge-success'
                              : e.map_status === 'Started'
                              ? 'badge-warning'
                              : 'badge-info'
                          }`}
                        >
                          {e.map_status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setInstrExam(e)}>
                            <Info size={14} /> Instructions
                          </button>

                          {e.active_attempt_id ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => navigate(`/portal/exam/${e.active_attempt_id}`)}
                            >
                              <RotateCw size={14} /> Continue Exam
                            </button>
                          ) : e.map_status === 'Completed' && !canRetake ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => navigate('/my-results')}
                            >
                              <BookOpen size={14} /> View Result
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => handleStart(e.map_id)}
                            >
                              <Play size={14} /> Start Exam
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={safePage} totalPages={totalPages} total={total} label="exams" onPageChange={setPage} />
      </div>

      <Modal
        open={Boolean(instrExam)}
        title={`Exam Instructions — ${instrExam?.exam_name || ''}`}
        onClose={() => setInstrExam(null)}
        footer={
          <button type="button" className="btn btn-primary" onClick={() => setInstrExam(null)}>
            Close
          </button>
        }
      >
        {instrExam && (
          <div>
            <p style={{ marginBottom: 10 }}>
              <strong>Duration:</strong> {instrExam.duration_minutes} minutes | <strong>Total Questions:</strong>{' '}
              {instrExam.total_questions} | <strong>Total Marks:</strong> {instrExam.total_marks}
            </p>
            <div style={{ padding: 14, background: 'var(--surface-muted)', borderRadius: 8, whiteSpace: 'pre-wrap' }}>
              {instrExam.instructions || 'Read each question carefully. Select the best option and click Submit when finished.'}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
