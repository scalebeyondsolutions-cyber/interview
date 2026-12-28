import React, { useEffect, useState } from 'react';
import { Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Modal } from '../components/Modal';

const EMPTY_FORM = {
  question_text: '',
  question_type: 'MCQ',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_answer: 'A',
  subject: '',
  difficulty: 'Medium',
  marks: 1,
  negative_marks: 0,
  status: 'Active',
};

export const QuestionsPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const load = async (targetPage = page) => {
    try {
      const qs = new URLSearchParams({
        page: String(targetPage),
        limit: '10',
        ...(search ? { search } : {}),
        ...(subject ? { subject } : {}),
        ...(difficulty ? { difficulty } : {}),
      });
      const res = await apiFetch(`/questions?${qs.toString()}`);
      setItems(res.items || []);
      setSubjects(res.subjects || []);
      setTotal(res.total || 0);
      setPage(res.page || 1);
      setTotalPages(res.totalPages || 1);
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load(1);
  }, [search, subject, difficulty]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (q: any) => {
    setEditing(q);
    setForm({
      question_text: q.question_text,
      question_type: q.question_type || 'MCQ',
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      correct_answer: q.correct_answer,
      subject: q.subject,
      difficulty: q.difficulty,
      marks: q.marks,
      negative_marks: q.negative_marks,
      status: q.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await apiFetch(`/questions/${editing.id}`, { method: 'PUT', body: JSON.stringify(form) });
      } else {
        await apiFetch('/questions', { method: 'POST', body: JSON.stringify(form) });
      }
      setModalOpen(false);
      load(page);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this question?')) return;
    await apiFetch(`/questions/${id}`, { method: 'DELETE' });
    load(page);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Question Bank</h1>
          <p className="page-subtitle">Manage multiple-choice questions, marks, and difficulty levels</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Question
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <input
            className="form-control"
            placeholder="Search by ID, question, or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 260 }}
          />
          <select className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className="form-control" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">All Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Question ID</th>
                <th>Question</th>
                <th>Subject</th>
                <th>Difficulty</th>
                <th>Marks / Neg</th>
                <th>Answer</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ color: 'var(--text-muted)' }}>No questions found.</td></tr>
              ) : (
                items.map((q) => (
                  <tr key={q.id}>
                    <td><code>{q.question_code}</code></td>
                    <td style={{ maxWidth: 320 }}>
                      <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {q.question_text}
                      </div>
                    </td>
                    <td>{q.subject}</td>
                    <td>
                      <span
                        className={`badge ${
                          q.difficulty === 'Easy' ? 'badge-success' : q.difficulty === 'Hard' ? 'badge-danger' : 'badge-warning'
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    </td>
                    <td>+{q.marks} / -{q.negative_marks}</td>
                    <td><strong>{q.correct_answer}</strong></td>
                    <td>
                      <span className={`badge ${q.status === 'Active' ? 'badge-success' : 'badge-neutral'}`}>
                        {q.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewItem(q)} title="View">
                          <Eye size={14} />
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(q)} title="Edit">
                          <Edit2 size={14} />
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(q.id)} title="Delete">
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

        <div className="pagination">
          <span>Showing page {page} of {totalPages} ({total} total questions)</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => load(page - 1)}>
              Previous
            </button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => load(page + 1)}>
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Question Modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit Question (${editing.question_code})` : 'Add Question'}
        onClose={() => setModalOpen(false)}
        wide
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="question-form" className="btn btn-primary">Save Question</button>
          </>
        }
      >
        <form id="question-form" onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">Question Title / Question Text *</label>
            <textarea
              className="form-control"
              value={form.question_text}
              onChange={(e) => setForm({ ...form, question_text: e.target.value })}
              required
            />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Option A *</label>
              <input className="form-control" value={form.option_a} onChange={(e) => setForm({ ...form, option_a: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Option B *</label>
              <input className="form-control" value={form.option_b} onChange={(e) => setForm({ ...form, option_b: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Option C *</label>
              <input className="form-control" value={form.option_c} onChange={(e) => setForm({ ...form, option_c: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Option D *</label>
              <input className="form-control" value={form.option_d} onChange={(e) => setForm({ ...form, option_d: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Correct Answer *</label>
              <select className="form-control" value={form.correct_answer} onChange={(e) => setForm({ ...form, correct_answer: e.target.value })}>
                <option value="A">Option A</option>
                <option value="B">Option B</option>
                <option value="C">Option C</option>
                <option value="D">Option D</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Subject / Category *</label>
              <input className="form-control" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Difficulty Level</label>
              <select className="form-control" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Question Type</label>
              <select className="form-control" value={form.question_type} onChange={(e) => setForm({ ...form, question_type: e.target.value })}>
                <option value="MCQ">MCQ</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Marks</label>
              <input type="number" step="0.25" className="form-control" value={form.marks} onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Negative Marks</label>
              <input type="number" step="0.25" className="form-control" value={form.negative_marks} onChange={(e) => setForm({ ...form, negative_marks: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* View Question Modal */}
      <Modal open={Boolean(viewItem)} title={`Question Details — ${viewItem?.question_code || ''}`} onClose={() => setViewItem(null)}>
        {viewItem && (
          <div>
            <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>{viewItem.question_text}</p>
            <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
              {(['A', 'B', 'C', 'D'] as const).map((opt) => (
                <div
                  key={opt}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: viewItem.correct_answer === opt ? 'var(--success-bg)' : 'var(--surface-muted)',
                  }}
                >
                  <strong>{opt}.</strong> {viewItem[`option_${opt.toLowerCase()}`]}
                  {viewItem.correct_answer === opt && <span className="badge badge-success" style={{ marginLeft: 8 }}>Correct</span>}
                </div>
              ))}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Subject: <strong>{viewItem.subject}</strong> | Difficulty: <strong>{viewItem.difficulty}</strong> | Marks: <strong>+{viewItem.marks} / -{viewItem.negative_marks}</strong>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
