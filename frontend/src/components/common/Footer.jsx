import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="footer">
    <div className="container">
      <div className="footer-grid">
        <div className="footer-col">
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 16 }}>Lastmile</h4>
          <p style={{ fontSize: 13, maxWidth: 240 }}>
            Zone-based routing, live tracking, and transparent pricing for every delivery —
            built for teams shipping B2B and B2C.
          </p>
        </div>
        <div className="footer-col">
          <h4>Product</h4>
          <a href="/#how-it-works">How it works</a>
          <a href="/#vision">Our vision</a>
          <Link to="/register">Create account</Link>
        </div>
        <div className="footer-col">
          <h4>For partners</h4>
          <Link to="/apply-agent">Apply as delivery agent</Link>
          <Link to="/login">Agent login</Link>
        </div>
        <div className="footer-col">
          <h4>Account</h4>
          <Link to="/login">Log in</Link>
          <Link to="/register">Register</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Lastmile Delivery Tracker</span>
        <span className="mono">Built for tracked, zone-based delivery</span>
      </div>
    </div>
  </footer>
);

export default Footer;