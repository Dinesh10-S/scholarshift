import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpenCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { signIn } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setBusy(true);

    try {
      await signIn(email, password);

      navigate(
        location.state?.from?.pathname || '/dashboard',
        { replace: true }
      );

    } catch (err) {
      setError(
        err.response?.data?.message ||
        (err.request
          ? 'Could not reach the ScholarShift API. Check the connection and API URL, then restart the frontend if its environment settings changed.'
          : 'Unable to sign in. Please try again.')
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

        <div className="eyebrow">WELCOME BACK</div>

        <h1>Sign in to your account</h1>

        <p className="auth-description">
          Continue tracking scholarship policy changes
          and your saved analysis.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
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
              autoComplete="current-password"
              required
              placeholder="Enter your password"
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
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

        </form>

        <p className="auth-switch">
          New to ScholarShift? <Link to="/signup">Create an account</Link>
        </p>

        <p className="auth-footnote">
          Use a demo account for hackathon testing.
        </p>

      </section>
    </main>
  );
}