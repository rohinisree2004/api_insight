import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectMessage = location.state?.message || '';
  const redirectTarget = location.state?.from || '/projects';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-badge">AI</div>
          <div>
            <h2>Sign in to API Insight</h2>
            <p className="muted-text">
              Access your personal API projects and monitoring workspace.
            </p>
          </div>
        </div>

        {redirectMessage && !error && (
          <div className="alert-banner">{redirectMessage}</div>
        )}
        {error && <div className="error-banner">{error}</div>}
        {isAuthenticated && (
          <div className="info-banner">
            You are already signed in.{' '}
            <Link to="/projects">Go to Projects →</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer">
          <span>
            New here? <Link to="/register">Create an account</Link>
          </span>
          <Link to="/dashboard">Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
