import React, { useEffect, useState } from 'react';
import { Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { apiFetch, paginateArray } from '../lib/api';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';

const EMPTY_EXAM = {
  exam_name: '',
  exam_code: '',
  description: '',
  duration_minutes: 60,
  total_marks: 0,
  pass_marks: 0,
  start_date: '',
  end_date: '',
  instructions: '',
  randomize_questions: false,
  allow_retake: false,
  status: 'Active',
};

export const ExamsPage: React.FC = () => {
  const [exams, setExams] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [bankQuestions, setBankQuestions] = useState<any[]>([]);
  const [qSearch, setQSearch] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewData, setViewData] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_EXAM });
  const [selectedQIds, setSelectedQIds] = useState<number[]>([]);

  const load = async () => {
    try {
      const data = await apiFetch<any[]>('/exams');
      setExams(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const loadQuestionBank = async () => {
    const res = await apiFetch(`/questions?all=true&status=Active`);
    setBankQuestions(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const toLocalInput = (dt: string | null) => {
    if (!dt) return '';
    return new Date(dt).toISOString().slice(0, 16);
  };

  const openCreate = async () => {
    setEditing(null);
    setForm({ ...EMPTY_EXAM });
    setSelectedQIds([]);
    await loadQuestionBank();
    setModalOpen(true);
  };

  const openEdit = async (exam: any) => {
    setEditing(exam);
    await loadQuestionBank();
    const detail = await apiFetch(`/exams/${exam.id}`);
    const e = detail.exam;
    setForm({
      exam_name: e.exam_name,
      exam_code: e.exam_code,
      description: e.description || '',
      duration_minutes: e.duration_minutes,
      total_marks: e.total_marks,
      pass_marks: e.pass_marks,
      start_date: toLocalInput(e.start_date),
      end_date: toLocalInput(e.end_date),
      instructions: e.instructions || '',
      randomize_questions: Boolean(e.randomize_questions),
      allow_retake: Boolean(e.allow_retake),
      status: e.status,
    });
    setSelectedQIds((detail.questions || []).map((q: any) => q.id));
    setModalOpen(true);
  };

  const openView = async (exam: any) => {
    const detail = await apiFetch(`/exams/${exam.id}`);
    setViewData(detail);
  };

  const toggleQuestion = (qId: number) => {
    const next = selectedQIds.includes(qId)
      ? selectedQIds.filter((id) => id !== qId)
      : [...selectedQIds, qId];
    setSelectedQIds(next);
    const sum = bankQuestions
      .filter((q) => next.includes(q.id))
      .reduce((acc, q) => acc + Number(q.marks || 0), 0);
    setForm((prev) => ({ ...prev, total_marks: sum }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        ...form,
        questionIds: selectedQIds,
      };
      if (editing) {
        await apiFetch(`/exams/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/exams', { method: 'POST', body: JSON.stringify(payload) });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this exam?')) return;
    await apiFetch(`/exams/${id}`, { method: 'DELETE' });
    load();
  };

  const filteredBank = bankQuestions.filter(
    (q) =>
      !qSearch ||
      q.question_text.toLowerCase().includes(qSearch.toLowerCase()) ||
      q.subject.toLowerCase().includes(qSearch.toLowerCase()) ||
      q.question_code.toLowerCase().includes(qSearch.toLowerCase())
  );

  const { pagedItems: pagedExams, page: safePage, totalPages, total } = paginateArray(exams, page, 25);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Exams</h1>
          <p className="page-subtitle">Create examinations, configure duration/marks, and map questions</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Create Exam
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Exam Code</th>
                <th>Exam Name</th>
                <th>Duration</th>
                <th>Questions</th>
                <th>Total / Pass Marks</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedExams.length === 0 ? (
                <tr><td colSpan={7} style={{ color: 'var(--text-muted)' }}>No exams created yet.</td></tr>
              ) : (
                pagedExams.map((e) => (
                  <tr key={e.id}>
                    <td><code>{e.exam_code}</code></td>
                    <td style={{ fontWeight: 600 }}>{e.exam_name}</td>
                    <td>{e.duration_minutes} mins</td>
                    <td>{e.mapped_question_count ?? e.total_questions}</td>
                    <td>{e.total_marks} / {e.pass_marks}</td>
                    <td>
                      <span className={`badge ${e.status === 'Active' ? 'badge-success' : 'badge-neutral'}`}>
                        {e.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openView(e)} title="View">
                          <Eye size={14} />
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(e)} title="Edit">
                          <Edit2 size={14} />
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(e.id)} title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={safePage} totalPages={totalPages} total={total} label="exams" onPageChange={setPage} />
      </div>

      {/* Create / Edit Exam Modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit Exam (${editing.exam_code})` : 'Create Exam'}
        onClose={() => setModalOpen(false)}
        wide
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="exam-form" className="btn btn-primary">Save Exam</button>
          </>
        }
      >
        <form id="exam-form" onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Exam Name *</label>
              <input className="form-control" value={form.exam_name} onChange={(e) => setForm({ ...form, exam_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Exam Code *</label>
              <input className="form-control" value={form.exam_code} onChange={(e) => setForm({ ...form, exam_code: e.target.value })} placeholder="e.g. EXAM-2026-01" required />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (Minutes) *</label>
              <input type="number" className="form-control" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Total Marks</label>
              <input type="number" step="0.5" className="form-control" value={form.total_marks} onChange={(e) => setForm({ ...form, total_marks: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Pass Marks</label>
              <input type="number" step="0.5" className="form-control" value={form.pass_marks} onChange={(e) => setForm({ ...form, pass_marks: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Exam Start Date</label>
              <input type="datetime-local" className="form-control" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Exam End Date</label>
              <input type="datetime-local" className="form-control" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 20, marginBottom: 14 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={form.randomize_questions} onChange={(e) => setForm({ ...form, randomize_questions: e.target.checked })} />
              <span>Randomize Questions (Yes / No)</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={form.allow_retake} onChange={(e) => setForm({ ...form, allow_retake: e.target.checked })} />
              <span>Allow Retake (Yes / No)</span>
            </label>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Instructions</label>
            <textarea className="form-control" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
          </div>

          <div style={{ marginTop: 16, border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <strong>Select Questions from Question Bank ({selectedQIds.length} selected)</strong>
              <input
                className="form-control"
                style={{ width: 240 }}
                placeholder="Filter questions..."
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
              />
            </div>
            <div style={{ maxHeight: 220, overflowY: 'auto', display: 'grid', gap: 6 }}>
              {filteredBank.map((q) => (
                <label
                  key={q.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: selectedQIds.includes(q.id) ? 'var(--primary-light)' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="checkbox" checked={selectedQIds.includes(q.id)} onChange={() => toggleQuestion(q.id)} />
                    <span>
                      <code>{q.question_code}</code> — {q.question_text}
                    </span>
                  </span>
                  <span className="badge badge-neutral">{q.subject} ({q.marks}m)</span>
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      {/* View Exam Modal */}
      <Modal open={Boolean(viewData)} title={`Exam Details — ${viewData?.exam?.exam_name || ''}`} onClose={() => setViewData(null)} wide>
        {viewData && (
          <div>
            <div className="form-grid" style={{ marginBottom: 16 }}>
              <div><strong>Code:</strong> {viewData.exam.exam_code}</div>
              <div><strong>Duration:</strong> {viewData.exam.duration_minutes} mins</div>
              <div><strong>Questions:</strong> {viewData.questions?.length || 0}</div>
              <div><strong>Marks / Pass:</strong> {viewData.exam.total_marks} / {viewData.exam.pass_marks}</div>
            </div>
            {viewData.exam.instructions && (
              <div style={{ padding: 12, background: 'var(--surface-muted)', borderRadius: 8, marginBottom: 14 }}>
                <strong>Instructions:</strong> {viewData.exam.instructions}
              </div>
            )}
            <h4 style={{ marginBottom: 8 }}>Mapped Questions ({viewData.questions?.length || 0})</h4>
            <div style={{ display: 'grid', gap: 6 }}>
              {(viewData.questions || []).map((q: any, i: number) => (
                <div key={q.id} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8 }}>
                  <strong>{i + 1}. [{q.question_code}]</strong> {q.question_text} <span className="badge badge-info">{q.marks} marks</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
