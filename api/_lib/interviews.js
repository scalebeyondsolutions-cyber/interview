export const ALLOWED_STATUSES = [
  'scheduled',
  'in_progress',
  'completed',
  'passed',
  'rejected',
  'cancelled',
];

export function normalizeDateTime(input) {
  if (!input) return null;
  const str = String(input).trim();
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 19).replace('T', ' ');
}

export function serializeInterview(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    candidateName: row.candidate_name,
    candidateEmail: row.candidate_email || '',
    roleTitle: row.role_title,
    companyOrTeam: row.company_or_team || '',
    roundName: row.round_name,
    interviewerName: row.interviewer_name || '',
    scheduledAt:
      row.scheduled_at instanceof Date
        ? row.scheduled_at.toISOString()
        : row.scheduled_at
          ? new Date(String(row.scheduled_at).replace(' ', 'T') + 'Z').toISOString()
          : null,
    durationMinutes: Number(row.duration_minutes || 45),
    status: row.status,
    score: row.score === null || row.score === undefined ? null : Number(row.score),
    meetingLink: row.meeting_link || '',
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function validateInterviewInput(body, { partial = false } = {}) {
  const data = {};
  const errors = [];

  if (!partial || body.candidateName !== undefined) {
    const val = String(body.candidateName || '').trim();
    if (val.length < 2) errors.push('Candidate name must be at least 2 characters.');
    data.candidate_name = val.slice(0, 140);
  }

  if (!partial || body.candidateEmail !== undefined) {
    const val = String(body.candidateEmail || '').trim();
    if (val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      errors.push('Candidate email format is invalid.');
    }
    data.candidate_email = val.slice(0, 191);
  }

  if (!partial || body.roleTitle !== undefined) {
    const val = String(body.roleTitle || '').trim();
    if (val.length < 2) errors.push('Role title is required.');
    data.role_title = val.slice(0, 140);
  }

  if (!partial || body.companyOrTeam !== undefined) {
    data.company_or_team = String(body.companyOrTeam || '').trim().slice(0, 140);
  }

  if (!partial || body.roundName !== undefined) {
    const val = String(body.roundName || 'Technical Round').trim();
    data.round_name = (val || 'Technical Round').slice(0, 80);
  }

  if (!partial || body.interviewerName !== undefined) {
    data.interviewer_name = String(body.interviewerName || '').trim().slice(0, 120);
  }

  if (!partial || body.scheduledAt !== undefined) {
    const dt = normalizeDateTime(body.scheduledAt);
    if (!dt) errors.push('A valid interview date and time is required.');
    data.scheduled_at = dt;
  }

  if (!partial || body.durationMinutes !== undefined) {
    const dur = Number(body.durationMinutes ?? 45);
    if (!Number.isInteger(dur) || dur < 10 || dur > 480) {
      errors.push('Duration must be between 10 and 480 minutes.');
    }
    data.duration_minutes = dur;
  }

  if (!partial || body.status !== undefined) {
    const st = String(body.status || 'scheduled').trim();
    if (!ALLOWED_STATUSES.includes(st)) {
      errors.push(`Status must be one of: ${ALLOWED_STATUSES.join(', ')}.`);
    }
    data.status = st;
  }

  if (!partial || body.score !== undefined) {
    if (body.score === null || body.score === '' || body.score === undefined) {
      data.score = null;
    } else {
      const score = Number(body.score);
      if (!Number.isInteger(score) || score < 0 || score > 100) {
        errors.push('Score must be an integer between 0 and 100.');
      }
      data.score = score;
    }
  }

  if (!partial || body.meetingLink !== undefined) {
    const link = String(body.meetingLink || '').trim();
    if (link && !/^https?:\/\//i.test(link)) {
      errors.push('Meeting link must start with http:// or https://.');
    }
    data.meeting_link = link.slice(0, 500);
  }

  if (!partial || body.notes !== undefined) {
    data.notes = String(body.notes || '').trim().slice(0, 4000);
  }

  return { data, errors };
}
