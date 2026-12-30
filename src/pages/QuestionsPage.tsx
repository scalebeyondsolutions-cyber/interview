import React, { useEffect, useState } from 'react';
import { Download, Edit2, Eye, Plus, Trash2, Upload } from 'lucide-react';
import { apiFetch, parseCsvLines } from '../lib/api';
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

  const [importOpen, setImportOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState('');

  const load = async (targetPage = page) => {
    try {
      const qs = new URLSearchParams({
        page: String(targetPage),
        limit: '25',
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

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const matrix = parseCsvLines(text);
      if (matrix.length < 2) {
        setImportMsg('CSV must have a header row and at least one question row.');
        setCsvRows([]);
        return;
      }
      const headers = matrix[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const pick = (row: string[], keys: string[]) => {
        for (const k of keys) {
          const idx = headers.indexOf(k);
          if (idx !== -1 && row[idx] !== undefined) return row[idx];
        }
        return '';
      };

      const parsed = matrix.slice(1).map((r) => ({
        question_text: pick(r, ['questiontext', 'question', 'title', 'questiontitle']),
        question_type: pick(r, ['questiontype', 'type']) || 'MCQ',
        option_a: pick(r, ['optiona', 'a']),
        option_b: pick(r, ['optionb', 'b']),
        option_c: pick(r, ['optionc', 'c']),
        option_d: pick(r, ['optiond', 'd']),
        correct_answer: pick(r, ['correctanswer', 'answer', 'correct']).toUpperCase(),
        subject: pick(r, ['subject', 'category']),
        difficulty: pick(r, ['difficulty', 'difficultylevel']) || 'Medium',
        marks: Number(pick(r, ['marks']) || 1),
        negative_marks: Number(pick(r, ['negativemarks', 'negative']) || 0),
        status: pick(r, ['status']) || 'Active',
      }));
      setCsvRows(parsed);
    };
    reader.readAsText(file);
  };

  const handleBulkImport = async () => {
    if (csvRows.length === 0) return;
    setImporting(true);
    setImportMsg('');
    try {
      const res = await apiFetch<{ created: number; skipped: number; errors: string[] }>('/questions/bulk', {
        method: 'POST',
        body: JSON.stringify({ questions: csvRows }),
      });
      setImportMsg(
        `Imported ${res.created} question(s). Skipped ${res.skipped}.${
          res.errors?.length ? ` Details: ${res.errors.slice(0, 3).join(' | ')}` : ''
        }`
      );
      load(1);
      if (res.created > 0) setCsvRows([]);
    } catch (err: any) {
      setImportMsg(err.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Question Bank</h1>
          <p className="page-subtitle">Manage multiple-choice questions, marks, and difficulty levels</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a
            href="/questions_model.csv"
            download="questions_model.csv"
            className="btn btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            <Download size={16} /> Model CSV File
          </a>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setCsvRows([]);
              setImportMsg('');
              setImportOpen(true);
            }}
          >
            <Upload size={16} /> Import from CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Question
          </button>
        </div>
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

      {/* Import Questions from CSV Modal */}
      <Modal
        open={importOpen}
        title="Import Questions from CSV"
        onClose={() => setImportOpen(false)}
        wide
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setImportOpen(false)}>Close</button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={csvRows.length === 0 || importing}
              onClick={handleBulkImport}
            >
              {importing ? 'Importing...' : `Import ${csvRows.length} Question(s)`}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            <Upload size={16} /> Choose CSV File
            <input type="file" accept=".csv,text/csv" onChange={handleCsvFileChange} hidden />
          </label>
          <a
            href="/questions_model.csv"
            download="questions_model.csv"
            className="btn btn-secondary btn-sm"
            style={{ textDecoration: 'none' }}
          >
            <Download size={14} /> Download Model CSV File
          </a>
        </div>

        {importMsg && <div className="alert-success">{importMsg}</div>}

        {csvRows.length > 0 && (
          <div className="table-wrap" style={{ maxHeight: 300 }}>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Question</th>
                  <th>Subject</th>
                  <th>Difficulty</th>
                  <th>Answer</th>
                  <th>Marks</th>
                </tr>
              </thead>
              <tbody>
                {csvRows.slice(0, 50).map((r, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.question_text}
                    </td>
                    <td>{r.subject}</td>
                    <td>{r.difficulty}</td>
                    <td><strong>{r.correct_answer}</strong></td>
                    <td>+{r.marks} / -{r.negative_marks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {csvRows.length > 50 && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                Showing first 50 of {csvRows.length} rows.
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
