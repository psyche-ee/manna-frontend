import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch, errorMessage } from '../api';
import { useAuth } from '../auth';
import type { AuthSession } from '../types';
import { AuthShell } from '../components/AuthShell';
import { ErrorBanner } from '../components/ui';

function safeReturnUrl(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/dashboard';
  }
  return value;
}

/**
 * Landing page for the activation link sent after password registration. The single-use token
 * is exchanged for a normal session, so a successful activation signs the user in.
 */
export default function Activate() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState('');
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const token = searchParams.get('token');
    const returnUrl = safeReturnUrl(searchParams.get('returnUrl'));

    if (!token) {
      setError('This activation link is missing its token. Sign in to request a new activation email.');
      return;
    }

    apiFetch<AuthSession>('/api/auth/activate', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((session) => {
        signIn(session);
        navigate(returnUrl, { replace: true });
      })
      .catch((err) => setError(errorMessage(err)));
  }, [navigate, searchParams, signIn]);

  return (
    <AuthShell
      title={error ? 'Activation failed' : 'Activating your account'}
      description={
        error
          ? 'The link may have expired or already been used. You can request a fresh one from the sign-in page.'
          : 'Confirming your email address and signing you in.'
      }
      busy={error
        ? undefined
        : {
            label: 'Activating your account...',
            description: 'Verifying your secure link and opening your workspace.',
          }}
      footer={(
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      )}
    >
      <ErrorBanner message={error} />
      {error && (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-muted-foreground">
            Sign in with your email and password to reach the resend option.
          </p>
          <Link
            to="/login"
            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-border bg-background text-sm font-medium transition-colors hover:bg-muted"
          >
            Go to sign in
          </Link>
        </div>
      )}
      {!error && (
        <p className="text-sm leading-6 text-muted-foreground">
          This only takes a moment. Keep this tab open while we confirm the link.
        </p>
      )}
    </AuthShell>
  );
}
