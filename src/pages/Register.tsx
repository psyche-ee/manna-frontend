import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import { apiFetch, errorMessage } from '../api';
import type { MessageResponse, RegisterResult } from '../types';
import { AuthShell } from '../components/AuthShell';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { Button, ErrorBanner, Field, InfoBanner, Input } from '../components/ui';

export default function Register() {
  const location = useLocation();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registration, setRegistration] = useState<RegisterResult | null>(null);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setResendMessage('');
    setLoading(true);

    try {
      const result = await apiFetch<RegisterResult>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, returnUrl: from }),
      });
      setRegistration(result);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!registration) return;

    setResending(true);
    setError('');
    setResendMessage('');

    try {
      const result = await apiFetch<MessageResponse>('/api/auth/resend-activation', {
        method: 'POST',
        body: JSON.stringify({ email: registration.email, returnUrl: from }),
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
      title={registration ? 'Check your inbox' : 'Create your account'}
      description={registration
        ? 'One quick step to confirm your email and open your workspace.'
        : 'Start a project, invite your team, and keep the work moving.'}
      busy={loading
        ? {
            label: 'Creating your account...',
            description: 'Preparing your activation email and secure workspace.',
          }
        : undefined}
      footer={registration ? (
        <>
          Already activated?{' '}
          <Link to="/login" state={{ from }} className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      ) : (
        <>
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      )}
    >
      {registration ? (
        <>
          <div className="flex flex-col items-center text-center">
            <span className="grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
              <MailCheck className="size-7" />
            </span>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              {registration.emailSent ? (
                <>
                  We sent an activation link to{' '}
                  <span className="font-semibold text-foreground">{registration.email}</span>.
                  <br />
                  Open it to activate your account and sign in automatically.
                </>
              ) : (
                <>
                  Your account for{' '}
                  <span className="font-semibold text-foreground">{registration.email}</span> is ready,
                  but the activation email could not be sent. Use the resend option below.
                </>
              )}
            </p>
          </div>

          {!registration.emailSent && (
            <div className="mt-4">
              <InfoBanner message={registration.message} />
            </div>
          )}

          {error && (
            <div className="mt-4">
              <ErrorBanner message={error} />
            </div>
          )}

          {resendMessage && (
            <div className="mt-4">
              <InfoBanner message={resendMessage} />
            </div>
          )}

          <div className="mt-5 space-y-3">
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={handleResend}
              disabled={resending}
            >
              {resending && <Loader2 className="size-4 animate-spin" />}
              {resending ? 'Sending a new link...' : 'Resend activation email'}
            </Button>
            <Link
              to="/login"
              state={{ from }}
              className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-border bg-background text-sm font-medium transition-colors hover:bg-muted"
            >
              Back to sign in
            </Link>
          </div>
        </>
      ) : (
        <>
          <ErrorBanner message={error} />
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Full name" htmlFor="fullName">
              <Input
                id="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Ada Lovelace"
                required
              />
            </Field>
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
            <Field label="Password" htmlFor="password" hint="Use at least 6 characters.">
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password"
                required
                minLength={6}
              />
            </Field>
            <Button type="submit" className="mt-2 w-full" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {loading ? 'Creating account...' : 'Create account'}
            </Button>
          </form>
          <GoogleSignInButton returnTo={from} />
        </>
      )}
    </AuthShell>
  );
}
