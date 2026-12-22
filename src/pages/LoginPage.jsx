import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, authError } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  const displayError = error || authError;

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to open your interview dashboard."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {displayError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={16} />
            <span>{displayError}</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="login-email">Email address</label>
          <div className="input-with-icon">
            <Mail size={16} className="input-icon-left" />
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder="you@company.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <div className="input-with-icon">
            <Lock size={16} className="input-icon-left" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className="input"
              style={{ paddingRight: 40 }}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="input-icon-right"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting && <Loader2 size={16} className="spin" />}
          Sign in to Dashboard
        </button>
      </form>

      <div className="auth-switch">
        New to PrepPulse? <Link to="/register">Create an account</Link>
      </div>
    </AuthLayout>
  );
}
