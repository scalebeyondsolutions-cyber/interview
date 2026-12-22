import { CheckCircle2, Database, RefreshCw, AlertTriangle, Server } from 'lucide-react';

const ENV_VARS = [
  { key: 'DATABASE_URL', desc: 'TiDB Cloud MySQL connection URI (recommended)' },
  { key: 'DB_HOST', desc: 'TiDB host (if not using DATABASE_URL)' },
  { key: 'DB_PORT', desc: 'TiDB port (usually 4000)' },
  { key: 'DB_USER', desc: 'TiDB Serverless username' },
  { key: 'DB_PASSWORD', desc: 'TiDB password' },
  { key: 'DB_NAME', desc: 'Database name (e.g. interview_db)' },
  { key: 'DB_SSL', desc: 'true for TiDB Cloud TLS 1.2+' },
  { key: 'JWT_SECRET', desc: 'Random 32+ byte secret for auth cookies' },
];

export default function EnvironmentView({ health, checkingHealth, onRecheck }) {
  const isOk = health?.status === 'ok';
  const isUnconfigured = health?.status === 'unconfigured';

  return (
    <div className="env-grid">
      <section className="env-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Database size={18} color="#4f46e5" />
            <h3 style={{ margin: 0 }}>TiDB Cloud Connection Status</h3>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRecheck}
            disabled={checkingHealth}
          >
            <RefreshCw size={14} className={checkingHealth ? 'spin' : ''} />
            Recheck
          </button>
        </div>

        <p>Live verification from your serverless API endpoint (<code>/api/health</code>).</p>

        {isOk ? (
          <div className="alert alert-success" style={{ marginBottom: 16 }}>
            <CheckCircle2 size={17} />
            <div>
              <strong>Connected to MySQL / TiDB</strong>
              <div style={{ fontSize: '0.8rem', marginTop: 2 }}>
                Database: <code>{health.dbName || 'default'}</code> · Checked at{' '}
                {health.timestamp ? new Date(health.timestamp).toLocaleTimeString() : 'just now'}
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`alert ${isUnconfigured ? 'alert-warning' : 'alert-error'}`}
            style={{ marginBottom: 16 }}
          >
            <AlertTriangle size={17} />
            <div>
              <strong>{isUnconfigured ? 'Database not configured' : 'Connection error'}</strong>
              <div style={{ fontSize: '0.8rem', marginTop: 2 }}>
                {health?.message || health?.error || 'Could not reach database.'}
              </div>
            </div>
          </div>
        )}

        <h3 style={{ marginTop: 18 }}>Initialize Database &amp; Seed Data</h3>
        <p>Run these commands locally after updating your <code>.env</code> file:</p>
        <pre className="code-block">{`# 1. Create tables in TiDB Cloud
npm run db:init

# 2. Or create tables + seed demo account & sample interviews
npm run db:seed

# 3. Start local API + React Vite dev server
npm run dev`}</pre>
      </section>

      <section className="env-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Server size={18} color="#4f46e5" />
          <h3 style={{ margin: 0 }}>Required Environment Variables</h3>
        </div>
        <p>
          Configure these in <code>.env</code> locally and under{' '}
          <strong>Vercel Project Settings → Environment Variables</strong>.
        </p>

        <ul className="env-list">
          {ENV_VARS.map((item) => (
            <li key={item.key} className="env-item">
              <code>{item.key}</code>
              <span style={{ color: '#667085', textAlign: 'right', fontSize: '0.76rem' }}>
                {item.desc}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
