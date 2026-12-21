import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch, errorMessage } from '../api';
import { useAuth } from '../auth';
import { useProjects } from '../projects';
import { formatDateTime } from '../format';
import { ThemeToggle } from '../components/ThemeToggle';
import type { AcceptedInvitation, InvitationPreview } from '../types';
import {
  Button,
  Card,
  ErrorBanner,
  RoleBadge,
  Spinner,
} from '../components/ui';

function unavailableMessage(preview: InvitationPreview): string | null {
  if (preview.status === 'Accepted') return 'This invitation has already been accepted.';
  if (preview.status === 'Declined') return 'This invitation was declined.';
  if (preview.status === 'Expired') return 'This invitation has expired. Ask a project Admin for a new invitation.';
  if (preview.status === 'Revoked') return 'This invitation has been revoked.';
  if (!preview.canAccept) return 'This project is no longer accepting new members.';
  return null;
}

export default function InvitationAccept() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const { refresh, selectProject } = useProjects();

  const token = searchParams.get('token') ?? '';
  const returnTo = `${location.pathname}${location.search}`;

  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [acceptError, setAcceptError] = useState('');
  const [accepting, setAccepting] = useState(false);

  const loadPreview = useCallback(async () => {
    if (!token) {
      setError('This invitation link is missing its token.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await apiFetch<InvitationPreview>(
        `/api/invitations/preview?token=${encodeURIComponent(token)}`,
      );
      setPreview(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  const handleAccept = async () => {
    setAccepting(true);
    setAcceptError('');

    try {
      const result = await apiFetch<AcceptedInvitation>('/api/invitations/accept', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });

      await refresh();
      selectProject(result.projectId);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setAcceptError(errorMessage(err));
    } finally {
      setAccepting(false);
    }
  };

  const handleSwitchAccount = () => {
    signOut();
    navigate('/login', { state: { from: returnTo }, replace: true });
  };

  const emailMatches = preview && session
    ? session.email.toLowerCase() === preview.email.toLowerCase()
    : false;

  const unavailable = preview ? unavailableMessage(preview) : null;

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="relative mb-4 text-center">
          <Link to={session ? '/dashboard' : '/login'} className="inline-flex items-center">
            <img src="/logo.png" alt="ManNa" className="mx-auto h-16 w-auto" />
          </Link>
          <div className="absolute right-0 top-1/2 -translate-y-1/2">
            <ThemeToggle />
          </div>
        </div>

        <Card>
          <h1 className="text-2xl font-semibold text-foreground">Project invitation</h1>

          {loading ? (
            <Spinner label="Checking invitation..." />
          ) : error ? (
            <div className="mt-4">
              <ErrorBanner message={error} />
              <p className="text-sm text-muted-foreground">
                Invitation links are single-use and may have expired. Ask the project Admin to send a new one.
              </p>
            </div>
          ) : preview ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{preview.inviterName}</span>
                {' '}invited you to join
                {' '}
                <span className="font-medium text-foreground">{preview.projectName}</span>.
              </p>

              <dl className="mt-5 space-y-3 rounded-lg bg-bg-soft px-4 py-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Invited email</dt>
                  <dd className="font-medium text-foreground">{preview.email}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Role</dt>
                  <dd><RoleBadge role={preview.role} /></dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Expires</dt>
                  <dd className="font-medium text-foreground">{formatDateTime(preview.expiresAt)}</dd>
                </div>
              </dl>

              <div className="mt-5">
                <ErrorBanner message={acceptError} />
              </div>

              {unavailable ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                  {unavailable}
                </p>
              ) : !session ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Sign in or create an account using <span className="font-medium text-foreground">{preview.email}</span>
                    {' '}to accept this invitation.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Link
                      to="/login"
                      state={{ from: returnTo }}
                      className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
                    >
                      Sign in to accept
                    </Link>
                    <Link
                      to="/register"
                      state={{ from: returnTo }}
                      className="inline-flex items-center justify-center rounded-lg border border-primary/20 bg-background px-4 py-2 text-sm font-medium text-primary transition hover:bg-bg-soft"
                    >
                      Create an account
                    </Link>
                  </div>
                </>
              ) : !emailMatches ? (
                <>
                  <ErrorBanner
                    message={`You are signed in as ${session.email}. This invitation belongs to ${preview.email}.`}
                  />
                  <p className="text-sm text-muted-foreground">
                    Sign out and sign in with the invited email address to accept this invitation.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Button onClick={handleSwitchAccount}>Sign out and switch account</Button>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center justify-center rounded-lg border border-primary/20 bg-background px-4 py-2 text-sm font-medium text-primary transition hover:bg-bg-soft"
                    >
                      Back to dashboard
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    You are signed in as <span className="font-medium text-foreground">{session.email}</span>.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Button onClick={() => void handleAccept()} disabled={accepting}>
                      {accepting ? 'Joining...' : `Join as ${preview.role}`}
                    </Button>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center justify-center rounded-lg border border-primary/20 bg-background px-4 py-2 text-sm font-medium text-primary transition hover:bg-bg-soft"
                    >
                      Not now
                    </Link>
                  </div>
                </>
              )}
            </>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
