import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckSquare, Square, UserCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';

export const AssignExamPage: React.FC = () => {
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Top assignment options
  const [availableFrom, setAvailableFrom] = useState('');
  const [availableTo, setAvailableTo] = useState('');
  const [attemptLimit, setAttemptLimit] = useState(1);
  const [allowDuplicate, setAllowDuplicate] = useState(false);

  // Candidate search & filters
  const [candSearch, setCandSearch] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  // Selections
  const [selectedCandidates, setSelectedCandidates] = useState<number[]>([]);
  const [selectedExams, setSelectedExams] = useState<number[]>([]);

  useEffect(() => {
    apiFetch('/candidate-exam-map')
      .then((res) => {
        setCandidates(res.candidates || []);
        setExams(res.exams || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const colleges = useMemo(
    () =>
      Array.from(
        new Set(candidates.map((c) => c.college_name).filter((v): v is string => Boolean(v && v.trim())))
      ).sort(),
    [candidates]
  );

  const departments = useMemo(
    () =>
      Array.from(
        new Set(candidates.map((c) => c.department).filter((v): v is string => Boolean(v && v.trim())))
      ).sort(),
    [candidates]
  );

  const filteredCandidates = useMemo(() => {
    const q = candSearch.trim().toLowerCase();
    return candidates.filter((c) => {
      if (collegeFilter && (c.college_name || '') !== collegeFilter) return false;
      if (deptFilter && (c.department || '') !== deptFilter) return false;
      if (!q) return true;
      return (
        (c.candidate_name || '').toLowerCase().includes(q) ||
        (c.candidate_code || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.mobile || '').toLowerCase().includes(q)
      );
    });
  }, [candidates, candSearch, collegeFilter, deptFilter]);

  const toggleId = (id: number, list: number[], setList: React.Dispatch<React.SetStateAction<number[]>>) => {
    setList((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredCandidates.map((c) => c.id);
    setSelectedCandidates((prev) => Array.from(new Set([...prev, ...filteredIds])));
  };

  const handleDeselectAllFiltered = () => {
    const filteredSet = new Set(filteredCandidates.map((c) => c.id));
    setSelectedCandidates((prev) => prev.filter((id) => !filteredSet.has(id)));
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (selectedCandidates.length === 0 || selectedExams.length === 0) {
      setError('Please select at least one candidate and one exam.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ created: number; skipped: number }>('/candidate-exam-map', {
        method: 'POST',
        body: JSON.stringify({
          candidateIds: selectedCandidates,
          examIds: selectedExams,
          available_from: availableFrom ? new Date(availableFrom).toISOString() : null,
          available_to: availableTo ? new Date(availableTo).toISOString() : null,
          attempt_limit: Number(attemptLimit),
          allowDuplicate,
        }),
      });
      const msg = `Assigned ${res.created} exam(s).${res.skipped > 0 ? ` Skipped ${res.skipped} duplicate(s).` : ''}`;
      navigate('/candidate-exam-map', { state: { msg } });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="card">Loading candidates and exams...</div>;

  return (
    <form onSubmit={handleAssign}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Assign Exam(s) to Candidate(s)</h1>
          <p className="page-subtitle">Configure availability window, filter candidates, and assign examinations</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/candidate-exam-map')}>
            <ArrowLeft size={16} /> Back
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <UserCheck size={16} /> {submitting ? 'Assigning...' : 'Assign Selected'}
          </button>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {/* Top Options */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="form-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Exam Available From</label>
            <input
              type="datetime-local"
              className="form-control"
              value={availableFrom}
              onChange={(e) => setAvailableFrom(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Exam Available To</label>
            <input
              type="datetime-local"
              className="form-control"
              value={availableTo}
              onChange={(e) => setAvailableTo(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Attempt Limit</label>
            <input
              type="number"
              min={1}
              className="form-control"
              value={attemptLimit}
              onChange={(e) => setAttemptLimit(Number(e.target.value))}
            />
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={allowDuplicate}
            onChange={(e) => setAllowDuplicate(e.target.checked)}
          />
          <span>Allow duplicate assignment for same candidate and exam</span>
        </label>
      </div>

      {/* Bottom Panels: Select Candidates & Select Exams */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>
              Select Candidates ({selectedCandidates.length} selected)
            </h3>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleSelectAllFiltered}>
                <CheckSquare size={14} /> Select All ({filteredCandidates.length})
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleDeselectAllFiltered}>
                <Square size={14} /> Clear
              </button>
            </div>
          </div>

          {/* Search & Filters below Select Candidates */}
          <div className="toolbar" style={{ marginBottom: 12 }}>
            <input
              className="form-control"
              placeholder="Search name, no, email, or mobile..."
              value={candSearch}
              onChange={(e) => setCandSearch(e.target.value)}
              style={{ flex: 1, minWidth: 200 }}
            />
            <select
              className="form-control"
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
            >
              <option value="">All Colleges</option>
              {colleges.map((col) => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
            <select
              className="form-control"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div style={{ maxHeight: 380, overflowY: 'auto', display: 'grid', gap: 8 }}>
            {filteredCandidates.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', padding: 12 }}>No candidates match your search/filters.</div>
            ) : (
              filteredCandidates.map((c) => {
                const checked = selectedCandidates.includes(c.id);
                return (
                  <label
                    key={c.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: checked ? 'var(--primary-light)' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      style={{ marginTop: 3 }}
                      checked={checked}
                      onChange={() => toggleId(c.id, selectedCandidates, setSelectedCandidates)}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>
                        {c.candidate_name} <code style={{ fontSize: 12 }}>({c.candidate_code})</code>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {c.email} • {c.mobile}
                      </div>
                      {(c.college_name || c.department) && (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {[c.college_name, c.department].filter(Boolean).join(' — ')}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>
              Select Exams ({selectedExams.length} selected)
            </h3>
          </div>

          <div style={{ maxHeight: 440, overflowY: 'auto', display: 'grid', gap: 8 }}>
            {exams.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', padding: 12 }}>No active exams available.</div>
            ) : (
              exams.map((ex) => {
                const checked = selectedExams.includes(ex.id);
                return (
                  <label
                    key={ex.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: checked ? 'var(--primary-light)' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleId(ex.id, selectedExams, setSelectedExams)}
                      />
                      <span>
                        <strong>{ex.exam_name}</strong> <code>({ex.exam_code})</code>
                      </span>
                    </span>
                    <span className="badge badge-neutral">
                      {ex.total_questions} Qs • {ex.total_marks}m
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      </div>
    </form>
  );
};
