import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export const ManageRolePagesPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshContext } = useAuth();

  const [role, setRole] = useState<any>(null);
  const [pages, setPages] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch(`/roles/${id}/pages`)
      .then((res) => {
        setRole(res.role);
        setPages(res.pages || []);
        setSelectedIds(res.selectedPageIds || []);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  const togglePage = (pageId: number) => {
    setSelectedIds((prev) =>
      prev.includes(pageId) ? prev.filter((x) => x !== pageId) : [...prev, pageId]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await apiFetch(`/roles/${id}/pages`, {
        method: 'PUT',
        body: JSON.stringify({ pageIds: selectedIds }),
      });
      await refreshContext();
      setMsg('Role page permissions saved successfully.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const groups = Array.from(new Set(pages.map((p) => p.menu_group)));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Role Pages: {role?.name || '...'}</h1>
          <p className="page-subtitle">Select the pages this role is permitted to access</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/settings/roles')}>
            <ArrowLeft size={16} /> Back to Roles
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Permissions'}
          </button>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {msg && <div className="alert-success">{msg}</div>}

      <div className="card">
        <div style={{ marginBottom: 14, display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedIds(pages.map((p) => p.id))}
          >
            Select All
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedIds([])}
          >
            Clear All
          </button>
        </div>

        <div className="grid-2">
          {groups.map((grp) => (
            <div key={grp} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10, color: 'var(--primary)' }}>
                {grp}
              </div>
              {pages
                .filter((p) => p.menu_group === grp)
                .map((p) => (
                  <label
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      background: selectedIds.includes(p.id) ? 'var(--primary-light)' : 'transparent',
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={() => togglePage(p.id)}
                      />
                      <span style={{ fontWeight: 500 }}>{p.page_name}</span>
                    </span>
                    <code style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.route_path}</code>
                  </label>
                ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
