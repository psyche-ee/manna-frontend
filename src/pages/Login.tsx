import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ApiError, apiFetch, errorMessage } from '../api';
import { useAuth } from '../auth';
import type { AuthSession, MessageResponse } from '../types';
import { AuthShell } from '../components/AuthShell';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { Button, ErrorBanner, Field, InfoBanner, Input } from '../components/ui';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [notActivated, setNotActivated] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setResendMessage('');
    setNotActivated(false);
    setLoading(true);

    try {
      const result = await apiFetch<AuthSession>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      signIn(result);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setNotActivated(true);
        setError('');
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) return;

    setResending(true);
    setError('');
    setResendMessage('');

    try {
      const result = await apiFetch<MessageResponse>('/api/auth/resend-activation', {
        method: 'POST',
        body: JSON.stringify({ email, returnUrl: from }),
      });
      setResendMessage(result.message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to pick up where your team left off."
      busy={loading
        ? {
            label: 'Signing you in...',
            description: 'Checking your credentials and opening your workspace.',
          }
        : undefined}
      footer={(
        <>
          New to ManNa?{' '}
          <Link to="/register" state={{ from }} className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </>
      )}
    >
      <ErrorBanner message={error} />
      {resendMessage && <InfoBanner message={resendMessage} />}
      {notActivated && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <p className="font-medium">Your account is waiting for activation.</p>
          <p className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-300">
            Open the activation link we sent to {email || 'your inbox'}, then try signing in again.
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-3 w-full"
            onClick={handleResend}
            disabled={resending || !email}
          >
            {resending && <Loader2 className="size-4 animate-spin" />}
            {resending ? 'Sending a new link...' : 'Resend activation email'}
          </Button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            required
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
            required
          />
        </Field>
        <div className="-mt-1 flex justify-end">
          <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="mt-2 w-full" disabled={loading}>
          {loading && <Loader2 className="size-4 animate-spin" />}
          {loading ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
      <GoogleSignInButton returnTo={from} />
    </AuthShell>
  );
}
