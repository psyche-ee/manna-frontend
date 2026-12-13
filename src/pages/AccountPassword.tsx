import { useState } from 'react';
import type { FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { changePassword, errorMessage } from '../api';
import { useAuth } from '../auth';
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  InfoBanner,
  Input,
  PageHeader,
  SuccessBanner,
} from '../components/ui';

export default function AccountPassword() {
  const { session, signIn } = useAuth();
  const hasPassword = session?.hasPassword !== false;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [emailNotice, setEmailNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setEmailNotice('');

    if (newPassword !== confirmPassword) {
      setError('The two new passwords do not match.');
      return;
    }

    setSaving(true);

    try {
      const result = await changePassword(
        hasPassword ? currentPassword : null,
        newPassword,
      );

      setNotice(result.message || 'Your password has been updated.');
      if (!result.emailSent && result.emailMessage) {
        setEmailNotice(result.emailMessage);
      }

      if (session) {
        signIn({ ...session, hasPassword: true });
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Password"
        description="Keep your ManNa account secure. We email a confirmation whenever your password changes."
      />

      <ErrorBanner message={error} />
      <SuccessBanner message={notice} />
      <InfoBanner message={emailNotice} />

      <Card>
        <div className="mb-5 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <KeyRound className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {hasPassword ? 'Change your password' : 'Set a password'}
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {hasPassword
                ? 'Enter your current password, then choose a new one. Your other signed-in devices stay signed in until their sessions expire.'
                : 'You signed in with Google, so this account does not have a password yet. Set one to sign in with email as well.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {hasPassword && (
            <Field label="Current password" htmlFor="current-password">
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="Your current password"
                required
              />
            </Field>
          )}
          <Field label="New password" htmlFor="account-new-password" hint="Use at least 6 characters.">
            <Input
              id="account-new-password"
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
          <Field label="Confirm new password" htmlFor="account-confirm-password">
            <Input
              id="account-confirm-password"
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
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Updating...' : hasPassword ? 'Change password' : 'Set password'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
