import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpenCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setBusy(true);

    try {
      await signUp(name, email, password);
      navigate('/profile', { replace: true });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to create account. Check database connection.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">

        <Link to="/" className="auth-brand">
          <span className="brand-mark">
            <BookOpenCheck size={22}/>
          </span>
          <span>
            <strong>ScholarShift</strong>
            <small>POLICY INTELLIGENCE</small>
          </span>
        </Link>

        <div className="eyebrow">GET STARTED</div>

        <h1>Create your account</h1>

        <p className="auth-description">
          Create a student account to save your profile
          and scholarship analysis history.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>

          <label>
            Full name
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              minLength={2}
              maxLength={100}
              required
              placeholder="Your name"
            />
          </label>

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              minLength={8}
              required
              placeholder="At least 8 characters"
            />
          </label>

          {error && (
            <div className="inline-alert">{error}</div>
          )}

          <button
            className="button auth-submit"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Creating account…' : 'Create account'}
          </button>

        </form>

        <p className="auth-switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>

      </section>
    </main>
  );
}