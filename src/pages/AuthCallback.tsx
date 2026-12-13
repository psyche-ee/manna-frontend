import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getSessionFromToken } from '../api';
import { useAuth } from '../auth';
import { AuthShell } from '../components/AuthShell';
import { ErrorBanner, Spinner } from '../components/ui';

function safeReturnUrl(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/dashboard';
  }
  return value;
}

/**
 * Landing page for the backend OAuth redirect. The JWT arrives in the URL fragment so it is
 * never sent to a server or included in a referrer; it is removed from the address bar as soon
 * as it has been exchanged for the current user's profile.
 */
export default function AuthCallback() {
  const navigate = useNavigate();
  const { session, signIn } = useAuth();
  const [error, setError] = useState('');
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = params.get('token');
    const providerError = params.get('error');
    const returnUrl = safeReturnUrl(params.get('returnUrl'));

    window.history.replaceState(null, '', window.location.pathname);

    if (token) {
      getSessionFromToken(token)
        .then((nextSession) => {
          signIn(nextSession);
          navigate(returnUrl, { replace: true });
        })
        .catch(() => setError('We could not finish signing you in. Please try again.'));
      return;
    }

    if (session) {
      navigate(returnUrl, { replace: true });
      return;
    }

    setError(providerError || 'Google sign-in did not return a session.');
  }, [navigate, session, signIn]);

  return (
    <AuthShell
      title={error ? 'Sign-in failed' : 'Signing you in'}
      description={
        error
          ? 'No account changes were made. You can go back and try again.'
          : 'Hang tight while we finish connecting your Google account.'
      }
      footer={(
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      )}
    >
      <ErrorBanner message={error} />
      {!error && <Spinner label="Completing Google sign-in..." />}
      {error && (
        <Link
          to="/login"
          className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-border bg-background text-sm font-medium transition-colors hover:bg-muted"
        >
          Try another way
        </Link>
      )}
    </AuthShell>
  );
}
