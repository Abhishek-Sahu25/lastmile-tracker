import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login(form.email, form.password);

      if (user.role === 'customer') {
        navigate('/customer/dashboard');
      } else if (user.role === 'delivery_agent') {
        navigate('/agent/dashboard');
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: 850,
        margin: '50px auto',
        padding: '0 20px',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <span className="eyebrow">Welcome back</span>
        <h2 style={{ marginTop: 8, marginBottom: 8 }}>Log in</h2>
        <p style={{ fontSize: 14, color: 'var(--color-muted)' }}>
          Login to continue to your account
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(260px, 320px)',
          gap: 24,
          alignItems: 'stretch',
        }}
      >
        {/* Login Box */}
        <form
          onSubmit={handleSubmit}
          className="card"
          style={{
            padding: 24,
          }}
        >
          <label className="field-label">Email</label>

          <input
            type="email"
            className="input"
            style={{ marginBottom: 14 }}
            value={form.email}
            onChange={(e) =>
              setForm({ ...form, email: e.target.value })
            }
            placeholder="Enter your email"
            required
          />

          <label className="field-label">Password</label>

          <input
            type="password"
            className="input"
            style={{ marginBottom: 18 }}
            value={form.password}
            onChange={(e) =>
              setForm({ ...form, password: e.target.value })
            }
            placeholder="Enter your password"
            required
          />

          {error && (
            <p
              style={{
                color: 'var(--color-danger)',
                fontSize: 13,
                marginBottom: 12,
              }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%' }}
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>

          <p
            style={{
              fontSize: 13,
              marginTop: 18,
              textAlign: 'center',
            }}
          >
            Don't have an account?{' '}
            <Link
              to="/register"
              style={{ color: 'var(--color-accent)' }}
            >
              Register
            </Link>
          </p>

          <p
            style={{
              fontSize: 13,
              marginTop: 6,
              textAlign: 'center',
            }}
          >
            Want to deliver with us?{' '}
            <Link
              to="/apply-agent"
              style={{ color: 'var(--color-accent)' }}
            >
              Apply as an agent
            </Link>
          </p>
        </form>

        {/* Admin Test Credentials */}
        <div
          className="card"
          style={{
            padding: 24,
            border: '1px solid var(--color-accent)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: 22 }}>🔐</span>

            <h3
              style={{
                margin: 0,
                fontSize: 17,
              }}
            >
              Admin Test Account
            </h3>
          </div>

          <p
            style={{
              fontSize: 13,
              lineHeight: 1.5,
              marginBottom: 18,
              color: 'var(--color-muted)',
            }}
          >
            Want to test the admin dashboard? Use the credentials below.
          </p>

          {/* Email */}
          <div style={{ marginBottom: 14 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 5,
              }}
            >
              EMAIL
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'var(--color-background)',
                border: '1px solid var(--color-border)',
                fontSize: 14,
                fontFamily: 'monospace',
                wordBreak: 'break-all',
              }}
            >
              abhi@lastmile.com
            </div>
          </div>

          {/* Password */}
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 5,
              }}
            >
              PASSWORD
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'var(--color-background)',
                border: '1px solid var(--color-border)',
                fontSize: 14,
                fontFamily: 'monospace',
              }}
            >
              Abhi@123
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              background: 'rgba(59, 130, 246, 0.08)',
              fontSize: 12,
              lineHeight: 1.5,
            }}
          >
            <strong>Note:</strong> This is a test admin account.
            <br />
            Enter these credentials manually in the login form.
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;