import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export const LoginPage: React.FC = () => {
  const { login, appSettings, refreshPublicSettings } = useAuth();
  const navigate = useNavigate();

  const [loginType, setLoginType] = useState<'staff' | 'candidate'>('staff');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const pages = await login(username, password, loginType);
      const firstRoute = pages[0]?.route_path || (loginType === 'candidate' ? '/my-exams' : '/dashboard');
      navigate(firstRoute);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitDb = async () => {
    setError('');
    setInfo('');
    try {
      const res = await apiFetch<{ message: string }>('/setup', { method: 'POST' });
      setInfo(res.message);
      await refreshPublicSettings();
    } catch (err: any) {
      setError(err.message || 'Database initialization failed');
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          {appSettings.logo_url ? (
            <img
              src={appSettings.logo_url}
              alt="Logo"
              style={{ width: 52, height: 52, borderRadius: 12, objectFit: 'cover', marginBottom: 10 }}
            />
          ) : (
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 12,
                background: 'var(--primary-light)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: 22,
                marginBottom: 10,
              }}
            >
              {(appSettings.company_name || 'A').slice(0, 1)}
            </div>
          )}
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>{appSettings.company_name || 'Apex Exam Portal'}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Sign in to access your role-based workspace
          </p>
        </div>

        <div className="tabs" style={{ justifyContent: 'center' }}>
          <button
            type="button"
            className={`tab-btn ${loginType === 'staff' ? 'active' : ''}`}
            onClick={() => {
              setLoginType('staff');
              setError('');
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={16} /> Admin / Staff
            </span>
          </button>
          <button
            type="button"
            className={`tab-btn ${loginType === 'candidate' ? 'active' : ''}`}
            onClick={() => {
              setLoginType('candidate');
              setError('');
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <GraduationCap size={16} /> Candidate Portal
            </span>
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}
        {info && <div className="alert-success">{info}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              className="form-control"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={loginType === 'candidate' ? 'Enter candidate username' : 'Enter staff username'}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                style={{ paddingRight: 40 }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 2,
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '10px 14px', marginTop: 6 }} disabled={submitting}>
            {submitting ? 'Signing in...' : loginType === 'candidate' ? 'Sign In to Candidate Portal' : 'Sign In'}
          </button>
        </form>

        {appSettings.dbNotInitialized && (
          <div style={{ marginTop: 18 }}>
            <button type="button" className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={handleInitDb}>
              Initialize TiDB Tables & Seed Data
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
