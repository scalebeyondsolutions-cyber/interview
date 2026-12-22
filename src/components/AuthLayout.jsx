import { useEffect, useState } from 'react';
import { CalendarCheck, Database, ShieldCheck, Layers, Sparkles } from 'lucide-react';
import { api } from '../lib/api.js';

export default function AuthLayout({ title, subtitle, children }) {
  const [health, setHealth] = useState({ state: 'checking', label: 'Checking TiDB connection...' });

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (!active) return;
        setHealth({
          state: 'ok',
          label: `TiDB connected${res.dbName ? ` · ${res.dbName}` : ''}`,
        });
      })
      .catch((err) => {
        if (!active) return;
        if (err.code === 'DB_NOT_CONFIGURED') {
          setHealth({ state: 'warn', label: 'TiDB env vars not configured yet' });
        } else {
          setHealth({ state: 'error', label: err.message || 'Database unavailable' });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const dotClass =
    health.state === 'ok' ? 'dot dot-ok' : health.state === 'warn' ? 'dot dot-warn' : 'dot dot-error';

  return (
    <div className="auth-shell">
      <aside className="auth-brand-panel">
        <div className="auth-brand-top">
          <div className="brand-mark">
            <span className="brand-logo-box">
              <Layers size={18} />
            </span>
            <span>PrepPulse</span>
          </div>
        </div>

        <div className="auth-brand-content">
          <div className="auth-eyebrow">
            <Sparkles size={13} />
            Interview Operations Workspace
          </div>
          <h1>Keep every interview stage sharp and on track.</h1>
          <p>
            Coordinate candidate rounds, score feedback in real time, and monitor hiring velocity
            from a single dashboard backed by TiDB Cloud and Vercel.
          </p>

          <ul className="auth-feature-list">
            <li>
              <span className="auth-feature-icon">
                <CalendarCheck size={15} />
              </span>
              <span>Unified scheduling, live meeting links, and round tracking</span>
            </li>
            <li>
              <span className="auth-feature-icon">
                <ShieldCheck size={15} />
              </span>
              <span>Secure HttpOnly JWT sessions with bcrypt password hashing</span>
            </li>
            <li>
              <span className="auth-feature-icon">
                <Database size={15} />
              </span>
              <span>MySQL-compatible TiDB Cloud Serverless persistence over TLS</span>
            </li>
          </ul>
        </div>

        <div className="auth-brand-footer">
          <span className="stack-pill">React + Vite</span>
          <span className="stack-pill">Vercel Functions</span>
          <span className="stack-pill">TiDB Cloud (MySQL)</span>
        </div>
      </aside>

      <main className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-card-mobile-brand brand-mark">
            <span className="brand-logo-box">
              <Layers size={18} />
            </span>
            <span>PrepPulse</span>
          </div>

          <h2>{title}</h2>
          <p className="auth-subtitle">{subtitle}</p>

          {children}

          <div className="auth-db-banner" role="status">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span className={dotClass} />
              <span>{health.label}</span>
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
