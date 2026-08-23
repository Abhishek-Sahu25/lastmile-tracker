import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>Last-Mile Tracker</Link>

      <div style={styles.links}>
        {!user && (
          <>
            <Link to="/login" style={styles.link}>Login</Link>
            <Link to="/register" style={styles.link}>Register</Link>
          </>
        )}

        {user?.role === 'customer' && (
          <>
            <Link to="/customer/dashboard" style={styles.link}>My Orders</Link>
            <Link to="/customer/place-order" style={styles.link}>Place Order</Link>
          </>
        )}

        {user?.role === 'delivery_agent' && (
          <Link to="/agent/dashboard" style={styles.link}>My Deliveries</Link>
        )}

        {user?.role === 'admin' && (
          <>
            <Link to="/admin/dashboard" style={styles.link}>All Orders</Link>
            <Link to="/admin/zones" style={styles.link}>Zones</Link>
            <Link to="/admin/ratecards" style={styles.link}>Rate Cards</Link>
            <Link to="/admin/agents" style={styles.link}>Agents</Link>
          </>
        )}

        {user && (
          <button onClick={handleLogout} style={styles.logoutBtn}>
            Logout ({user.name})
          </button>
        )}
      </div>
    </nav>
  );
};

const styles = {
  nav: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 24px',
    background: '#1a1a2e',
    color: '#fff',
  },
  brand: { color: '#fff', fontWeight: 'bold', fontSize: 18, textDecoration: 'none' },
  links: { display: 'flex', alignItems: 'center', gap: 16 },
  link: { color: '#e0e0e0', textDecoration: 'none', fontSize: 14 },
  logoutBtn: {
    background: '#e63946',
    color: '#fff',
    border: 'none',
    padding: '6px 12px',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 13,
  },
};

export default Navbar;