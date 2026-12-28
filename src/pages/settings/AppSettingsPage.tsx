import React, { useEffect, useState } from 'react';
import { Save, Upload } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export const AppSettingsPage: React.FC = () => {
  const { refreshPublicSettings } = useAuth();
  const [tab, setTab] = useState<'details' | 'configuration'>('details');
  const [form, setForm] = useState({
    company_name: '',
    description: '',
    address: '',
    city: '',
    pincode: '',
    gst_no: '',
    msme_no: '',
    logo_url: '',
    email_id: '',
    email_password: '',
    whatsapp_config_url: '',
    instagram_url: '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/app-settings')
      .then((res) => setForm((prev) => ({ ...prev, ...res })))
      .catch((err) => setError(err.message));
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logo_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await apiFetch('/app-settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshPublicSettings();
      setMsg('Application settings saved and applied to Navbar.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">App Settings</h1>
          <p className="page-subtitle">Configure company branding and external integrations</p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {msg && <div className="alert-success">{msg}</div>}

      <div className="card">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'details' ? 'active' : ''}`}
            onClick={() => setTab('details')}
          >
            Details
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'configuration' ? 'active' : ''}`}
            onClick={() => setTab('configuration')}
          >
            Configuration
          </button>
        </div>

        <form onSubmit={handleSave}>
          {tab === 'details' ? (
            <div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Company Name *</label>
                  <input
                    className="form-control"
                    value={form.company_name || ''}
                    onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    className="form-control"
                    value={form.city || ''}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input
                    className="form-control"
                    value={form.pincode || ''}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">GST No</label>
                  <input
                    className="form-control"
                    value={form.gst_no || ''}
                    onChange={(e) => setForm({ ...form, gst_no: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">MSME NO</label>
                  <input
                    className="form-control"
                    value={form.msme_no || ''}
                    onChange={(e) => setForm({ ...form, msme_no: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-control"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea
                  className="form-control"
                  value={form.address || ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Logo — File Upload</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  {form.logo_url && (
                    <img
                      src={form.logo_url}
                      alt="Logo Preview"
                      style={{ width: 56, height: 56, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)' }}
                    />
                  )}
                  <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                    <Upload size={16} /> Upload Logo
                    <input type="file" accept="image/*" onChange={handleLogoUpload} hidden />
                  </label>
                  {form.logo_url && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setForm({ ...form, logo_url: '' })}
                    >
                      Remove Logo
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">EMail ID</label>
                <input
                  type="email"
                  className="form-control"
                  value={form.email_id || ''}
                  onChange={(e) => setForm({ ...form, email_id: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Password</label>
                <input
                  type="password"
                  className="form-control"
                  value={form.email_password || ''}
                  onChange={(e) => setForm({ ...form, email_password: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Whatsapp Config URL</label>
                <input
                  className="form-control"
                  value={form.whatsapp_config_url || ''}
                  onChange={(e) => setForm({ ...form, whatsapp_config_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Instagram URL</label>
                <input
                  className="form-control"
                  value={form.instagram_url || ''}
                  onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
                  placeholder="https://instagram.com/..."
                />
              </div>
            </div>
          )}

          <div style={{ marginTop: 18 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
