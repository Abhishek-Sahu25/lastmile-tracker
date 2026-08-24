import { useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

const AgentApply = () => {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await axiosClient.post('/auth/apply-agent', form);
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit application');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="page-content" style={{ maxWidth: 440, margin: '40px auto', textAlign: 'center' }}>
        <div className="card" style={{ padding: 32 }}>
          <span className="eyebrow">Application received</span>
          <h2 style={{ marginTop: 12 }}>You're in the queue.</h2>
          <p>
            An admin will review your application. Once approved, you'll be able to log in
            with the email and password you just set.
          </p>
          <Link to="/" className="btn btn-outline" style={{ marginTop: 8 }}>Back to home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content" style={{ maxWidth: 440, margin: '0 auto' }}>
      <span className="eyebrow">Delivery partners</span>
      <h2 style={{ marginTop: 8 }}>Apply as a delivery agent</h2>
      <p style={{ marginBottom: 24 }}>
        Fill this in and an admin will review your application. You'll be notified by
        being able to log in once approved.
      </p>

      <form onSubmit={handleSubmit} className="card" style={{ padding: 24 }}>
        <label className="field-label">Full name</label>
        <input className="input" style={{ marginBottom: 14 }} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />

        <label className="field-label">Email</label>
        <input className="input" style={{ marginBottom: 14 }} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />

        <label className="field-label">Phone</label>
        <input className="input" style={{ marginBottom: 14 }} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />

        <label className="field-label">Password</label>
        <input className="input" style={{ marginBottom: 18 }} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />

        {error && <p style={{ color: 'var(--color-danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}

        <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: '100%' }}>
          {submitting ? 'Submitting...' : 'Submit application'}
        </button>
      </form>

      <p style={{ fontSize: 13, marginTop: 16, textAlign: 'center' }}>
        Already approved? <Link to="/login" style={{ color: 'var(--color-accent)' }}>Log in</Link>
      </p>
    </div>
  );
};

export default AgentApply;