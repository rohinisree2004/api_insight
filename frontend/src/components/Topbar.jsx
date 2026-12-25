import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Topbar({ title, onMenuClick }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-toggle-btn"
          onClick={onMenuClick}
          aria-label="Toggle navigation menu"
        >
          Menu
        </button>
        <div>
          <h1 className="topbar-title">{title}</h1>
          <span className="topbar-subtitle">
            API Insight • Quality Monitoring & Diagnostics
          </span>
        </div>
      </div>

      <div className="topbar-right">
        {isAuthenticated ? (
          <>
            <span className="status-chip status-chip-neutral">
              {user.name} ({user.email})
            </span>
            <Link to="/projects" className="btn btn-primary btn-sm">
              My Projects
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-secondary btn-sm"
            >
              Sign Out
            </button>
          </>
        ) : (
          <>
            <span className="status-chip status-chip-neutral">
              Not signed in
            </span>
            <Link to="/login" className="btn btn-primary btn-sm">
              Sign In
            </Link>
            <Link to="/register" className="btn btn-secondary btn-sm">
              Register
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
