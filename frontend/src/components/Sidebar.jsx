import { NavLink } from 'react-router-dom';

const mainLinks = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/projects', label: 'Projects' },
  { to: '/tester', label: 'API Tester' },
  { to: '/endpoints', label: 'Endpoints' },
  { to: '/monitoring', label: 'Monitoring' },
  { to: '/incidents', label: 'Incidents' },
  { to: '/settings', label: 'Settings' },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand">
        <div className="brand-badge">AI</div>
        <div>
          <div className="brand-title">API Insight</div>
          <div className="brand-subtitle">Quality & Diagnostics</div>
        </div>
        <button
          type="button"
          className="sidebar-close-btn"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          ×
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        <div className="nav-section-label">Workspace</div>
        {mainLinks.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'nav-link-active' : ''}`
            }
          >
            {item.label}
          </NavLink>
        ))}

        <div className="nav-section-label">Account Screens</div>
        <NavLink
          to="/login"
          onClick={onClose}
          className={({ isActive }) =>
            `nav-link ${isActive ? 'nav-link-active' : ''}`
          }
        >
          Login
        </NavLink>
        <NavLink
          to="/register"
          onClick={onClose}
          className={({ isActive }) =>
            `nav-link ${isActive ? 'nav-link-active' : ''}`
          }
        >
          Register
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div className="phase-pill">Phase 7: JSON Schema</div>
        <p className="sidebar-note">
          JSON Schema contract validation & scheduled checks active.
        </p>
      </div>
    </aside>
  );
}
