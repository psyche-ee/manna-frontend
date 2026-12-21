import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import { errorMessage, requestPasswordReset } from '../api';
import { AuthShell } from '../components/AuthShell';
import { Button, ErrorBanner, Field, Input } from '../components/ui';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await requestPasswordReset(email);
      setMessage(result.message);
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={sent ? 'Check your inbox' : 'Reset your password'}
      description={sent
        ? 'If the address belongs to an account, a secure reset link is on its way.'
        : 'Enter the email address you use for ManNa and we will send a single-use reset link.'}
      busy={loading
        ? {
            label: 'Sending your reset link...',
            description: 'Preparing the secure link and handing it to the email provider.',
          }
        : undefined}
      footer={(
        <>
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Back to sign in
          </Link>
        </>
      )}
    >
      {sent ? (
        <>
          <div className="flex flex-col items-center text-center">
            <span className="grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
              <MailCheck className="size-7" />
            </span>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              {message || 'If that email belongs to an account, a password reset email is on its way.'}
            </p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              The link expires shortly and can only be used once. Check your spam folder if it does not arrive.
            </p>
          </div>
          <div className="mt-5 space-y-3">
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => {
                setSent(false);
                setMessage('');
              }}
            >
              Use a different email
            </Button>
            <Link
              to="/login"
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
            <Field label="Email" htmlFor="forgot-email">
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                required
              />
            </Field>
            <Button type="submit" className="mt-2 w-full" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {loading ? 'Sending reset link...' : 'Send reset link'}
            </Button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
