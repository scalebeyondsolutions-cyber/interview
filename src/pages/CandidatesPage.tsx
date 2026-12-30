import React, { useEffect, useState } from 'react';
import { Download, Edit2, Eye, Plus, Trash2, Upload } from 'lucide-react';
import { apiFetch, downloadCsv } from '../lib/api';
import { Modal } from '../components/Modal';

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(current.trim());
        current = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(current.trim());
        if (row.some((cell) => cell !== '')) rows.push(row);
        row = [];
        current = '';
      } else {
        current += ch;
      }
    }
  }
  row.push(current.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

const EMPTY_CANDIDATE = {
  candidate_name: '',
  email: '',
  mobile: '',
  gender: '',
  dob: '',
  qualification: '',
  college_name: '',
  department: '',
  passed_out_year: '',
  address: '',
  registration_date: new Date().toISOString().slice(0, 10),
  username: '',
  password: '',
  status: 'Active',
};

export const CandidatesPage: React.FC = () => {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [genderOptions, setGenderOptions] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_CANDIDATE });

  const [importOpen, setImportOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState('');

  const load = async () => {
    try {
      const qs = new URLSearchParams({
        ...(search ? { search } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      const data = await apiFetch<any[]>(`/candidates?${qs.toString()}`);
      setCandidates(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    apiFetch<any[]>('/master-data/by-code/GENDER')
      .then(setGenderOptions)
      .catch(() => setGenderOptions([]));
  }, []);

  useEffect(() => {
    load();
  }, [search, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_CANDIDATE, registration_date: new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  };

  const openEdit = (c: any) => {
    setEditing(c);
    setForm({
      candidate_name: c.candidate_name,
      email: c.email,
      mobile: c.mobile,
      gender: c.gender || '',
      dob: c.dob ? String(c.dob).slice(0, 10) : '',
      qualification: c.qualification || '',
      college_name: c.college_name || '',
      department: c.department || '',
      passed_out_year: c.passed_out_year ? String(c.passed_out_year) : '',
      address: c.address || '',
      registration_date: c.registration_date ? String(c.registration_date).slice(0, 10) : '',
      username: c.username,
      password: '',
      status: c.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await apiFetch(`/candidates/${editing.id}`, { method: 'PUT', body: JSON.stringify(form) });
      } else {
        await apiFetch('/candidates', { method: 'POST', body: JSON.stringify(form) });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this candidate?')) return;
    await apiFetch(`/candidates/${id}`, { method: 'DELETE' });
    load();
  };

  const handleExportCsv = () => {
    downloadCsv(
      'candidates.csv',
      ['Candidate ID', 'Name', 'Email', 'Mobile', 'Gender', 'Qualification', 'College', 'Department', 'Passed Out Year', 'Username', 'Status'],
      candidates.map((c) => [
        c.candidate_code,
        c.candidate_name,
        c.email,
        c.mobile,
        c.gender,
        c.qualification,
        c.college_name,
        c.department,
        c.passed_out_year,
        c.username,
        c.status,
      ])
    );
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
        setImportMsg('CSV must have a header row and at least one candidate row.');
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
        candidate_name: pick(r, ['candidatename', 'name', 'fullname']),
        email: pick(r, ['email', 'emailaddress']),
        mobile: pick(r, ['mobile', 'mobilenumber', 'phone']),
        gender: pick(r, ['gender']),
        dob: pick(r, ['dob', 'dateofbirth']),
        qualification: pick(r, ['qualification']),
        college_name: pick(r, ['collegename', 'college']),
        department: pick(r, ['department', 'dept']),
        passed_out_year: pick(r, ['passedoutyear', 'year']),
        address: pick(r, ['address']),
        username: pick(r, ['username', 'user']),
        password: pick(r, ['password', 'pass']) || 'pass123',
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
      const res = await apiFetch<{ created: number; skipped: number; errors: string[] }>('/candidates/bulk', {
        method: 'POST',
        body: JSON.stringify({ candidates: csvRows }),
      });
      setImportMsg(
        `Imported ${res.created} candidate(s). Skipped ${res.skipped}.${
          res.errors?.length ? ` Details: ${res.errors.slice(0, 3).join(' | ')}` : ''
        }`
      );
      load();
      if (res.created > 0) setCsvRows([]);
    } catch (err: any) {
      setImportMsg(err.message);
    } finally {
      setImporting(false);
    }
  };

  const downloadSampleCsv = () => {
    downloadCsv(
      'candidates_template.csv',
      ['Candidate Name', 'Email', 'Mobile', 'Gender', 'DOB', 'Qualification', 'College Name', 'Department', 'Passed Out Year', 'Address', 'Username', 'Password', 'Status'],
      [['Priya Nair', 'priya@example.com', '9876501234', 'Female', '2003-05-14', 'B.Tech', 'ABC Engineering College', 'Computer Science', '2025', 'Bengaluru', 'priya.nair', 'pass123', 'Active']]
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Candidates</h1>
          <p className="page-subtitle">Manage registered candidates and their portal credentials</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a
            href="/candidates_model.csv"
            download="candidates_model.csv"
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
          <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
            <Download size={16} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Candidate
          </button>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <input
            className="form-control"
            placeholder="Search name, ID, email, mobile, college..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 260 }}
          />
          <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Candidate ID</th>
                <th>Name</th>
                <th>Email / Mobile</th>
                <th>College & Dept</th>
                <th>Username</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {candidates.length === 0 ? (
                <tr><td colSpan={7} style={{ color: 'var(--text-muted)' }}>No candidates found.</td></tr>
              ) : (
                candidates.map((c) => (
                  <tr key={c.id}>
                    <td><code>{c.candidate_code}</code></td>
                    <td style={{ fontWeight: 600 }}>{c.candidate_name}</td>
                    <td>
                      <div>{c.email}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.mobile}</div>
                    </td>
                    <td>
                      <div>{c.college_name || '-'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.department || ''}</div>
                    </td>
                    <td><code>{c.username}</code></td>
                    <td>
                      <span className={`badge ${c.status === 'Active' ? 'badge-success' : 'badge-neutral'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewItem(c)} title="Profile">
                          <Eye size={14} />
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(c)} title="Edit">
                          <Edit2 size={14} />
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)} title="Delete">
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
      </div>

      {/* Add / Edit Candidate Modal */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit Candidate (${editing.candidate_code})` : 'Add Candidate'}
        onClose={() => setModalOpen(false)}
        wide
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="cand-form" className="btn btn-primary">Save Candidate</button>
          </>
        }
      >
        <form id="cand-form" onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Candidate Name *</label>
              <input className="form-control" value={form.candidate_name} onChange={(e) => setForm({ ...form, candidate_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Mobile Number *</label>
              <input className="form-control" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Gender</label>
              <select className="form-control" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="">Select Gender</option>
                {genderOptions.length > 0 ? (
                  genderOptions.map((g) => (
                    <option key={g.id} value={g.value_name}>{g.value_name}</option>
                  ))
                ) : (
                  <>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </>
                )}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input type="date" className="form-control" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Qualification</label>
              <input className="form-control" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">College Name</label>
              <input className="form-control" value={form.college_name} onChange={(e) => setForm({ ...form, college_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <input className="form-control" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Passed Out Year</label>
              <input type="number" className="form-control" value={form.passed_out_year} onChange={(e) => setForm({ ...form, passed_out_year: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Registration Date</label>
              <input type="date" className="form-control" value={form.registration_date} onChange={(e) => setForm({ ...form, registration_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Username *</label>
              <input className="form-control" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">{editing ? 'New Password (optional)' : 'Password *'}</label>
              <input type="password" className="form-control" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editing} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
        </form>
      </Modal>

      {/* View Candidate Profile Modal */}
      <Modal open={Boolean(viewItem)} title={`Candidate Profile — ${viewItem?.candidate_code || ''}`} onClose={() => setViewItem(null)}>
        {viewItem && (
          <div className="form-grid">
            <div><strong>Name:</strong> {viewItem.candidate_name}</div>
            <div><strong>Email:</strong> {viewItem.email}</div>
            <div><strong>Mobile:</strong> {viewItem.mobile}</div>
            <div><strong>Gender:</strong> {viewItem.gender || '-'}</div>
            <div><strong>DOB:</strong> {viewItem.dob ? String(viewItem.dob).slice(0, 10) : '-'}</div>
            <div><strong>Qualification:</strong> {viewItem.qualification || '-'}</div>
            <div><strong>College:</strong> {viewItem.college_name || '-'}</div>
            <div><strong>Department:</strong> {viewItem.department || '-'}</div>
            <div><strong>Passed Out:</strong> {viewItem.passed_out_year || '-'}</div>
            <div><strong>Username:</strong> <code>{viewItem.username}</code></div>
            <div style={{ gridColumn: '1 / -1' }}><strong>Address:</strong> {viewItem.address || '-'}</div>
          </div>
        )}
      </Modal>

      {/* Import Candidates from CSV Modal */}
      <Modal
        open={importOpen}
        title="Import Candidates from CSV"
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
              {importing ? 'Importing...' : `Import ${csvRows.length} Candidate(s)`}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            <Upload size={16} /> Choose CSV File
            <input type="file" accept=".csv,text/csv" onChange={handleCsvFileChange} hidden />
          </label>
          <button type="button" className="btn btn-secondary btn-sm" onClick={downloadSampleCsv}>
            <Download size={14} /> Download Sample CSV Template
          </button>
        </div>

        {importMsg && <div className="alert-success">{importMsg}</div>}

        {csvRows.length > 0 && (
          <div className="table-wrap" style={{ maxHeight: 300 }}>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>College</th>
                  <th>Department</th>
                  <th>Username</th>
                </tr>
              </thead>
              <tbody>
                {csvRows.slice(0, 50).map((r, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{r.candidate_name}</td>
                    <td>{r.email}</td>
                    <td>{r.mobile}</td>
                    <td>{r.college_name || '-'}</td>
                    <td>{r.department || '-'}</td>
                    <td><code>{r.username || r.email}</code></td>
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
