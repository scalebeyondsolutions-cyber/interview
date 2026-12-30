import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';

export const CandidateExamMapPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const stateMsg = (location.state as any)?.msg || '';

  const [maps, setMaps] = useState<any[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);

  const [search, setSearch] = useState('');
  const [filterCandidate, setFilterCandidate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState(stateMsg);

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
    load();
  }, [search, filterCandidate, filterStatus]);

  useEffect(() => {
    if (stateMsg) setMsg(stateMsg);
  }, [stateMsg]);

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
    </div>
  );
};
