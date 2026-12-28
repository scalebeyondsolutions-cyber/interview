import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Modal } from '../components/Modal';

export const CandidateExamMapPage: React.FC = () => {
  const [maps, setMaps] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);

  const [search, setSearch] = useState('');
  const [filterCandidate, setFilterCandidate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCandidates, setSelectedCandidates] = useState<number[]>([]);
  const [selectedExams, setSelectedExams] = useState<number[]>([]);
  const [availableFrom, setAvailableFrom] = useState('');
  const [availableTo, setAvailableTo] = useState('');
  const [attemptLimit, setAttemptLimit] = useState(1);
  const [allowDuplicate, setAllowDuplicate] = useState(false);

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
      setExams(res.exams || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [search, filterCandidate, filterStatus]);

  const toggleId = (id: number, list: number[], setList: (v: number[]) => void) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const res = await apiFetch<{ created: number; skipped: number }>('/candidate-exam-map', {
        method: 'POST',
        body: JSON.stringify({
          candidateIds: selectedCandidates,
          examIds: selectedExams,
          available_from: availableFrom || null,
          available_to: availableTo || null,
          attempt_limit: Number(attemptLimit),
          allowDuplicate,
        }),
      });
      setModalOpen(false);
      setSelectedCandidates([]);
      setSelectedExams([]);
      setMsg(`Assigned ${res.created} exam(s).${res.skipped > 0 ? ` Skipped ${res.skipped} duplicate(s).` : ''}`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this exam assignment?')) return;
    await apiFetch(`/candidate-exam-map/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Candidate Exam Map</h1>
          <p className="page-subtitle">Assign examinations to candidates and track completion status</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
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
              {maps.length === 0 ? (
                <tr><td colSpan={7} style={{ color: 'var(--text-muted)' }}>No exam assignments found.</td></tr>
              ) : (
                maps.map((m) => (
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
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(m.id)}>
                        <Trash2 size={14} /> Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title="Assign Exam(s) to Candidate(s)"
        onClose={() => setModalOpen(false)}
        wide
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="assign-form" className="btn btn-primary">Assign Selected</button>
          </>
        }
      >
        <form id="assign-form" onSubmit={handleAssign}>
          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>
                Select Candidates ({selectedCandidates.length})
              </div>
              <div style={{ maxHeight: 190, overflowY: 'auto', display: 'grid', gap: 6 }}>
                {candidates.map((c) => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedCandidates.includes(c.id)}
                      onChange={() => toggleId(c.id, selectedCandidates, setSelectedCandidates)}
                    />
                    <span>{c.candidate_name} ({c.candidate_code})</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>
                Select Exams ({selectedExams.length})
              </div>
              <div style={{ maxHeight: 190, overflowY: 'auto', display: 'grid', gap: 6 }}>
                {exams.map((ex) => (
                  <label key={ex.id} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedExams.includes(ex.id)}
                      onChange={() => toggleId(ex.id, selectedExams, setSelectedExams)}
                    />
                    <span>{ex.exam_name} ({ex.exam_code})</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Exam Available From</label>
              <input type="datetime-local" className="form-control" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Exam Available To</label>
              <input type="datetime-local" className="form-control" value={availableTo} onChange={(e) => setAvailableTo(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Attempt Limit</label>
              <input type="number" min={1} className="form-control" value={attemptLimit} onChange={(e) => setAttemptLimit(Number(e.target.value))} />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <input type="checkbox" checked={allowDuplicate} onChange={(e) => setAllowDuplicate(e.target.checked)} />
            <span>Allow duplicate assignment for same candidate and exam</span>
          </label>
        </form>
      </Modal>
    </div>
  );
};
