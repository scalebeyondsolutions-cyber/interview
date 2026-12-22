import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { ROUND_SUGGESTIONS, STATUS_OPTIONS, toLocalDateTimeInput } from '../lib/format.js';

const EMPTY_FORM = {
  candidateName: '',
  candidateEmail: '',
  roleTitle: '',
  companyOrTeam: '',
  roundName: 'Technical Round',
  interviewerName: '',
  scheduledAt: '',
  durationMinutes: 45,
  status: 'scheduled',
  score: '',
  meetingLink: '',
  notes: '',
};

export default function InterviewModal({ open, initialData, defaultInterviewer, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isEditing = Boolean(initialData?.id);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialData) {
      setForm({
        candidateName: initialData.candidateName || '',
        candidateEmail: initialData.candidateEmail || '',
        roleTitle: initialData.roleTitle || '',
        companyOrTeam: initialData.companyOrTeam || '',
        roundName: initialData.roundName || 'Technical Round',
        interviewerName: initialData.interviewerName || '',
        scheduledAt: toLocalDateTimeInput(initialData.scheduledAt),
        durationMinutes: initialData.durationMinutes || 45,
        status: initialData.status || 'scheduled',
        score: initialData.score === null || initialData.score === undefined ? '' : String(initialData.score),
        meetingLink: initialData.meetingLink || '',
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        interviewerName: defaultInterviewer || '',
        scheduledAt: toLocalDateTimeInput(null),
      });
    }
  }, [open, initialData, defaultInterviewer]);

  if (!open) return null;

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.candidateName.trim().length < 2) {
      setError('Please enter the candidate name.');
      return;
    }
    if (form.roleTitle.trim().length < 2) {
      setError('Please enter the role title.');
      return;
    }
    if (!form.scheduledAt) {
      setError('Please select a date and time for the interview.');
      return;
    }

    const payload = {
      candidateName: form.candidateName.trim(),
      candidateEmail: form.candidateEmail.trim(),
      roleTitle: form.roleTitle.trim(),
      companyOrTeam: form.companyOrTeam.trim(),
      roundName: form.roundName.trim() || 'Technical Round',
      interviewerName: form.interviewerName.trim(),
      scheduledAt: new Date(form.scheduledAt).toISOString(),
      durationMinutes: Number(form.durationMinutes) || 45,
      status: form.status,
      score: form.score === '' ? null : Number(form.score),
      meetingLink: form.meetingLink.trim(),
      notes: form.notes.trim(),
    };

    try {
      setSubmitting(true);
      await onSave(payload, initialData?.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save interview.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interview-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 id="interview-modal-title">
            {isEditing ? 'Edit Interview' : 'Schedule New Interview'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="candidateName">Candidate name *</label>
                <input
                  id="candidateName"
                  className="input"
                  value={form.candidateName}
                  onChange={(e) => updateField('candidateName', e.target.value)}
                  placeholder="e.g. Maya Patel"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="candidateEmail">Candidate email</label>
                <input
                  id="candidateEmail"
                  type="email"
                  className="input"
                  value={form.candidateEmail}
                  onChange={(e) => updateField('candidateEmail', e.target.value)}
                  placeholder="maya@example.com"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="roleTitle">Role title *</label>
                <input
                  id="roleTitle"
                  className="input"
                  value={form.roleTitle}
                  onChange={(e) => updateField('roleTitle', e.target.value)}
                  placeholder="e.g. Senior React Engineer"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="companyOrTeam">Company / Team</label>
                <input
                  id="companyOrTeam"
                  className="input"
                  value={form.companyOrTeam}
                  onChange={(e) => updateField('companyOrTeam', e.target.value)}
                  placeholder="e.g. Core Product"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="roundName">Interview round</label>
                <input
                  id="roundName"
                  className="input"
                  list="round-options"
                  value={form.roundName}
                  onChange={(e) => updateField('roundName', e.target.value)}
                  placeholder="Technical Round"
                />
                <datalist id="round-options">
                  {ROUND_SUGGESTIONS.map((round) => (
                    <option key={round} value={round} />
                  ))}
                </datalist>
              </div>
              <div className="field">
                <label htmlFor="interviewerName">Interviewer</label>
                <input
                  id="interviewerName"
                  className="input"
                  value={form.interviewerName}
                  onChange={(e) => updateField('interviewerName', e.target.value)}
                  placeholder="Assigned interviewer"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="scheduledAt">Date &amp; time *</label>
                <input
                  id="scheduledAt"
                  type="datetime-local"
                  className="input"
                  value={form.scheduledAt}
                  onChange={(e) => updateField('scheduledAt', e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="durationMinutes">Duration (minutes)</label>
                <input
                  id="durationMinutes"
                  type="number"
                  min="10"
                  max="480"
                  className="input"
                  value={form.durationMinutes}
                  onChange={(e) => updateField('durationMinutes', e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="status">Status</label>
                <select
                  id="status"
                  className="select"
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="score">Score (0–100)</label>
                <input
                  id="score"
                  type="number"
                  min="0"
                  max="100"
                  className="input"
                  value={form.score}
                  onChange={(e) => updateField('score', e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="meetingLink">Meeting link</label>
              <input
                id="meetingLink"
                type="url"
                className="input"
                value={form.meetingLink}
                onChange={(e) => updateField('meetingLink', e.target.value)}
                placeholder="https://meet.google.com/..."
              />
            </div>

            <div className="field">
              <label htmlFor="notes">Notes &amp; feedback</label>
              <textarea
                id="notes"
                className="textarea"
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Key evaluation topics, strengths, follow-up items..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting && <Loader2 size={15} className="spin" />}
              {isEditing ? 'Save Changes' : 'Schedule Interview'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
