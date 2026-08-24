import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form.name, form.email, form.password, form.phone);
      navigate('/customer/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '40px auto' }}>
      <span className="eyebrow">Get started</span>
      <h2 style={{ marginTop: 8, marginBottom: 4 }}>Create your account</h2>
      <p style={{ marginBottom: 20 }}>Creates a customer account. Agent access is applied for separately.</p>

      <form onSubmit={handleSubmit} className="card" style={{ padding: 24 }}>
        <label className="field-label">Full name</label>
        <input className="input" style={{ marginBottom: 14 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />

        <label className="field-label">Email</label>
        <input type="email" className="input" style={{ marginBottom: 14 }} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />

        <label className="field-label">Phone</label>
        <input className="input" style={{ marginBottom: 14 }} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />

        <label className="field-label">Password</label>
        <input type="password" className="input" style={{ marginBottom: 18 }} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />

        {error && <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: '100%' }}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p style={{ fontSize: 13, marginTop: 16, textAlign: 'center' }}>
        Already have an account? <Link to="/login" style={{ color: 'var(--color-accent)' }}>Log in</Link>
      </p>
    </div>
  );
};

export default Register;