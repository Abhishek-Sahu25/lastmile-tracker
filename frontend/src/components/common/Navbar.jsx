import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const SunIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8l1.8-1.8M18 6l1.8-1.8" />
  </svg>
);

const MoonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.6 15.3a8.5 8.5 0 1 1-9.9-12A7 7 0 0 0 20.6 15.3Z" />
  </svg>
);

const LogoMark = () => (
  <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="15" stroke="var(--color-accent)" strokeWidth="2" strokeDasharray="4 4" />
    <circle cx="16" cy="16" r="4.5" fill="var(--color-accent)" />
  </svg>
);

const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="navbar-brand-mark"><LogoMark /></span>
          <span className="navbar-brand-word">Lastmile</span>
        </Link>

        <nav className="navbar-links">
          {!user && (
            <>
              <a href="/#how-it-works" className="nav-link"><span className="nav-link-text">How it works</span></a>
              <a href="/#vision" className="nav-link"><span className="nav-link-text">Vision</span></a>
              <Link to="/apply-agent" className="nav-link"><span className="nav-link-text">Deliver with us</span></Link>
              <Link to="/login" className="nav-link"><span className="nav-link-text">Log in</span></Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
            </>
          )}

          {user?.role === 'customer' && (
            <>
              <Link to="/customer/dashboard" className={`nav-link ${isActive('/customer/dashboard') ? 'active' : ''}`}>My Orders</Link>
              <Link to="/customer/place-order" className="btn btn-primary btn-sm">Place Order</Link>
            </>
          )}

          {user?.role === 'delivery_agent' && (
            <Link to="/agent/dashboard" className={`nav-link ${isActive('/agent/dashboard') ? 'active' : ''}`}>My Deliveries</Link>
          )}

          {user?.role === 'admin' && (
            <>
              <Link to="/admin/dashboard" className={`nav-link ${isActive('/admin/dashboard') ? 'active' : ''}`}>Orders</Link>
              <Link to="/admin/zones" className={`nav-link ${isActive('/admin/zones') ? 'active' : ''}`}>Zones</Link>
              <Link to="/admin/ratecards" className={`nav-link ${isActive('/admin/ratecards') ? 'active' : ''}`}>Rate Cards</Link>
              <Link to="/admin/agents" className={`nav-link ${isActive('/admin/agents') ? 'active' : ''}`}>Agents</Link>
            </>
          )}

          <button onClick={toggleTheme} className="theme-toggle" aria-label="Toggle dark mode" title="Toggle theme">
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>

          {user && (
            <button onClick={handleLogout} className="btn btn-outline btn-sm">Logout</button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;