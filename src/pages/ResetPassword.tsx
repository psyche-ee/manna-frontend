import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { errorMessage, resetPassword } from '../api';
import { AuthShell } from '../components/AuthShell';
import { Button, ErrorBanner, Field, Input } from '../components/ui';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!token) {
      setError('This password reset link is missing its token.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await resetPassword(token, newPassword);
      setCompleted(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={completed ? 'Password updated' : 'Choose a new password'}
      description={completed
        ? 'Your password has been reset and the link is now used up.'
        : 'Set a new password for your account. The reset link can only be used once.'}
      busy={loading
        ? {
            label: 'Updating your password...',
            description: 'Saving the new password and sending a confirmation email.',
          }
        : undefined}
      footer={(
        <>
          Need a new link?{' '}
          <Link to="/forgot-password" className="font-semibold text-primary hover:underline">
            Request another reset email
          </Link>
        </>
      )}
    >
      {completed ? (
        <>
          <div className="flex flex-col items-center text-center">
            <span className="grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
              <ShieldCheck className="size-7" />
            </span>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              You can now sign in with your new password. We also sent a confirmation email so you know
              the change happened.
            </p>
          </div>
          <div className="mt-5 space-y-3">
            <Link
              to="/login"
              className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Go to sign in
            </Link>
          </div>
        </>
      ) : (
        <>
          <ErrorBanner message={error} />
          {!token ? (
            <p className="text-sm leading-6 text-muted-foreground">
              This link is incomplete. Request a new password reset email to continue.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="New password" htmlFor="new-password" hint="Use at least 6 characters.">
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Create a new password"
                  required
                  minLength={6}
                  maxLength={128}
                />
              </Field>
              <Field label="Confirm new password" htmlFor="confirm-password">
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat the new password"
                  required
                  minLength={6}
                  maxLength={128}
                />
              </Field>
              <Button type="submit" className="mt-2 w-full" disabled={loading}>
                {loading && <Loader2 className="size-4 animate-spin" />}
                {loading ? 'Updating password...' : 'Update password'}
              </Button>
            </form>
          )}
        </>
      )}
    </AuthShell>
  );
}
