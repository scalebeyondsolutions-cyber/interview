import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { apiFetch, paginateArray } from '../lib/api';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';

function toLocalInput(dt: string | null | undefined): string {
  if (!dt) return '';
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const CandidateExamMapPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const stateMsg = (location.state as any)?.msg || '';

  const [maps, setMaps] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [candidates, setCandidates] = useState<any[]>([]);

  const [search, setSearch] = useState('');
  const [filterCandidate, setFilterCandidate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState(stateMsg);

  // Edit modal state
  const [editingMap, setEditingMap] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    available_from: '',
    available_to: '',
    attempt_limit: 1,
    status: 'Assigned',
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const qs = new URLSearchParams({
        ...(search ? { search } : {}),
        ...(filterCandidate ? { candidateId: filterCandidate } : {}),
        ...(filterStatus ? { status: filterStatus } : {}),
      });
      const res = await apiFetch(`/candidate-exam-map?${qs.toString()}`);
      setMaps(res.maps || []);
      setCandidates(res.candidates || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    setPage(1);
    load();
  }, [search, filterCandidate, filterStatus]);

  useEffect(() => {
    if (stateMsg) setMsg(stateMsg);
  }, [stateMsg]);

  const openEdit = (m: any) => {
    setEditingMap(m);
    setEditForm({
      available_from: toLocalInput(m.available_from),
      available_to: toLocalInput(m.available_to),
      attempt_limit: Number(m.attempt_limit || 1),
      status: m.status || 'Assigned',
    });
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMap) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch(`/candidate-exam-map/${editingMap.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          available_from: editForm.available_from ? new Date(editForm.available_from).toISOString() : null,
          available_to: editForm.available_to ? new Date(editForm.available_to).toISOString() : null,
          attempt_limit: Number(editForm.attempt_limit),
          status: editForm.status,
        }),
      });
      setEditingMap(null);
      setMsg('Exam assignment updated successfully.');
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this exam assignment?')) return;
    await apiFetch(`/candidate-exam-map/${id}`, { method: 'DELETE' });
    load();
  };

  const { pagedItems: pagedMaps, page: safePage, totalPages, total } = paginateArray(maps, page, 25);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Candidate Exam Map</h1>
          <p className="page-subtitle">Assign examinations to candidates and track completion status</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/candidate-exam-map/assign')}>
          <Plus size={16} /> Assign Exam(s)
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {msg && <div className="alert-success">{msg}</div>}

      <div className="card">
        <div className="toolbar">
          <input
            className="form-control"
            placeholder="Search candidate or exam..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 240 }}
          />
          <select className="form-control" value={filterCandidate} onChange={(e) => setFilterCandidate(e.target.value)}>
            <option value="">All Candidates</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>{c.candidate_name} ({c.candidate_code})</option>
            ))}
          </select>
          <select className="form-control" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="Assigned">Assigned</option>
            <option value="Started">Started</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Exam</th>
                <th>Assignment Date</th>
                <th>Available Window</th>
                <th>Attempts</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagedMaps.length === 0 ? (
                <tr><td colSpan={7} style={{ color: 'var(--text-muted)' }}>No exam assignments found.</td></tr>
              ) : (
                pagedMaps.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m.candidate_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.candidate_code}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m.exam_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.exam_code}</div>
                    </td>
                    <td>{new Date(m.assignment_date).toLocaleDateString()}</td>
                    <td style={{ fontSize: 12 }}>
                      {m.available_from ? new Date(m.available_from).toLocaleString() : 'Anytime'} —{' '}
                      {m.available_to ? new Date(m.available_to).toLocaleString() : 'No Expiry'}
                    </td>
                    <td>{m.attempts_used} / {m.attempt_limit}</td>
                    <td>
                      <span
                        className={`badge ${
                          m.status === 'Completed' ? 'badge-success' : m.status === 'Started' ? 'badge-warning' : 'badge-info'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(m)}>
                          <Edit2 size={14} /> Edit
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(m.id)}>
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={safePage} totalPages={totalPages} total={total} label="assignments" onPageChange={setPage} />
      </div>

      <Modal
        open={Boolean(editingMap)}
        title={`Edit Exam Assignment — ${editingMap?.candidate_name || ''}`}
        onClose={() => setEditingMap(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setEditingMap(null)}>Cancel</button>
            <button type="submit" form="edit-map-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        {editingMap && (
          <form id="edit-map-form" onSubmit={handleEditSave}>
            <div style={{ marginBottom: 14, padding: 10, background: 'var(--surface-muted)', borderRadius: 8, fontSize: 13 }}>
              <strong>Candidate:</strong> {editingMap.candidate_name} ({editingMap.candidate_code})<br />
              <strong>Exam:</strong> {editingMap.exam_name} ({editingMap.exam_code})
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Exam Available From</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={editForm.available_from}
                  onChange={(e) => setEditForm({ ...editForm, available_from: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Exam Available To</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={editForm.available_to}
                  onChange={(e) => setEditForm({ ...editForm, available_to: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Attempt Limit</label>
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  value={editForm.attempt_limit}
                  onChange={(e) => setEditForm({ ...editForm, attempt_limit: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                >
                  <option value="Assigned">Assigned</option>
                  <option value="Started">Started</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
