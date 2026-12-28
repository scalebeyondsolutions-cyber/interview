import React, { useEffect, useState } from 'react';
import { Edit2, ListOrdered, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Modal } from '../../components/Modal';

export const MasterDataPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState('');

  // Master Data Add/Edit Modal
  const [mdModalOpen, setMdModalOpen] = useState(false);
  const [editingMd, setEditingMd] = useState<any>(null);
  const [mdForm, setMdForm] = useState({ code: '', name: '', description: '', is_active: true });

  // Values Popup Modal
  const [valModalOpen, setValModalOpen] = useState(false);
  const [activeMd, setActiveMd] = useState<any>(null);
  const [values, setValues] = useState<any[]>([]);
  const [editingVal, setEditingVal] = useState<any>(null);
  const [valForm, setValForm] = useState({ value_code: '', value_name: '', sequence_order: 1, is_active: true });

  const load = async () => {
    try {
      const data = await apiFetch<any[]>('/master-data');
      setItems(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAddMd = () => {
    setEditingMd(null);
    setMdForm({ code: '', name: '', description: '', is_active: true });
    setMdModalOpen(true);
  };

  const openEditMd = (md: any) => {
    setEditingMd(md);
    setMdForm({ code: md.code, name: md.name, description: md.description || '', is_active: Boolean(md.is_active) });
    setMdModalOpen(true);
  };

  const saveMd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editingMd) {
        await apiFetch(`/master-data/${editingMd.id}`, { method: 'PUT', body: JSON.stringify(mdForm) });
      } else {
        await apiFetch('/master-data', { method: 'POST', body: JSON.stringify(mdForm) });
      }
      setMdModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const openValuesModal = async (md: any) => {
    setActiveMd(md);
    setEditingVal(null);
    setValForm({ value_code: '', value_name: '', sequence_order: 1, is_active: true });
    setValModalOpen(true);
    const vals = await apiFetch<any[]>(`/master-data/${md.id}/values`);
    setValues(vals);
  };

  const saveValue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMd) return;
    try {
      if (editingVal) {
        await apiFetch(`/master-data/values/${editingVal.id}`, {
          method: 'PUT',
          body: JSON.stringify({ ...valForm, sequence_order: Number(valForm.sequence_order), is_active: valForm.is_active ? 1 : 0 }),
        });
      } else {
        await apiFetch(`/master-data/${activeMd.id}/values`, {
          method: 'POST',
          body: JSON.stringify({ ...valForm, sequence_order: Number(valForm.sequence_order), is_active: valForm.is_active ? 1 : 0 }),
        });
      }
      setEditingVal(null);
      setValForm({ value_code: '', value_name: '', sequence_order: values.length + 2, is_active: true });
      const vals = await apiFetch<any[]>(`/master-data/${activeMd.id}/values`);
      setValues(vals);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteValue = async (valueId: number) => {
    if (!activeMd) return;
    await apiFetch(`/master-data/values/${valueId}`, { method: 'DELETE' });
    const vals = await apiFetch<any[]>(`/master-data/${activeMd.id}/values`);
    setValues(vals);
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Master Data</h1>
          <p className="page-subtitle">Manage system dropdown categories and lookup values</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddMd}>
          <Plus size={16} /> Add Master Data
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Master Data</th>
                <th>Description</th>
                <th>Values Count</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((md) => (
                <tr key={md.id}>
                  <td><code>{md.code}</code></td>
                  <td style={{ fontWeight: 600 }}>{md.name}</td>
                  <td>{md.description || '-'}</td>
                  <td>{md.value_count}</td>
                  <td>
                    <span className={`badge ${md.is_active ? 'badge-success' : 'badge-neutral'}`}>
                      {md.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        title="Manage Values"
                        onClick={() => openValuesModal(md)}
                      >
                        <ListOrdered size={14} /> Values
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditMd(md)}
                      >
                        <Edit2 size={14} /> Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Master Data Modal */}
      <Modal
        open={mdModalOpen}
        title={editingMd ? 'Edit Master Data' : 'Add Master Data'}
        onClose={() => setMdModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setMdModalOpen(false)}>Cancel</button>
            <button type="submit" form="md-form" className="btn btn-primary">Save</button>
          </>
        }
      >
        <form id="md-form" onSubmit={saveMd}>
          <div className="form-group">
            <label className="form-label">Code *</label>
            <input className="form-control" value={mdForm.code} onChange={(e) => setMdForm({ ...mdForm, code: e.target.value })} placeholder="e.g. GENDER" required />
          </div>
          <div className="form-group">
            <label className="form-label">Master Data Name *</label>
            <input className="form-control" value={mdForm.name} onChange={(e) => setMdForm({ ...mdForm, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" value={mdForm.description} onChange={(e) => setMdForm({ ...mdForm, description: e.target.value })} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={mdForm.is_active} onChange={(e) => setMdForm({ ...mdForm, is_active: e.target.checked })} />
            <span>Active</span>
          </label>
        </form>
      </Modal>

      {/* Values Popup Modal */}
      <Modal
        open={valModalOpen}
        title={`Master Data Values — ${activeMd?.name || ''}`}
        onClose={() => setValModalOpen(false)}
        wide
      >
        <form onSubmit={saveValue} style={{ marginBottom: 18, padding: 14, background: 'var(--surface-muted)', borderRadius: 8 }}>
          <div className="form-grid">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Value Code *</label>
              <input
                className="form-control"
                value={valForm.value_code}
                onChange={(e) => setValForm({ ...valForm, value_code: e.target.value })}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Value Name *</label>
              <input
                className="form-control"
                value={valForm.value_name}
                onChange={(e) => setValForm({ ...valForm, value_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Sequence Order</label>
              <input
                type="number"
                className="form-control"
                value={valForm.sequence_order}
                onChange={(e) => setValForm({ ...valForm, sequence_order: Number(e.target.value) })}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0, justifyContent: 'flex-end' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <input
                  type="checkbox"
                  checked={valForm.is_active}
                  onChange={(e) => setValForm({ ...valForm, is_active: e.target.checked })}
                />
                <span>Is Active</span>
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  {editingVal ? 'Update Value' : 'Add Value'}
                </button>
                {editingVal && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditingVal(null);
                      setValForm({ value_code: '', value_name: '', sequence_order: 1, is_active: true });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Value Code</th>
                <th>Value Name</th>
                <th>Sequence Order</th>
                <th>Is Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {values.length === 0 ? (
                <tr><td colSpan={5} style={{ color: 'var(--text-muted)' }}>No values configured yet.</td></tr>
              ) : (
                values.map((v) => (
                  <tr key={v.id}>
                    <td><code>{v.value_code}</code></td>
                    <td style={{ fontWeight: 600 }}>{v.value_name}</td>
                    <td>{v.sequence_order}</td>
                    <td>
                      <span className={`badge ${v.is_active ? 'badge-success' : 'badge-neutral'}`}>
                        {v.is_active ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setEditingVal(v);
                            setValForm({
                              value_code: v.value_code,
                              value_name: v.value_name,
                              sequence_order: v.sequence_order,
                              is_active: Boolean(v.is_active),
                            });
                          }}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => deleteValue(v.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
};
