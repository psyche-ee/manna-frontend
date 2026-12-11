import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { apiFetch, errorMessage } from '../api';
import { useProjects } from '../projects';
import { formatDateTime } from '../format';
import type {
  EmailDelivery,
  Invitation,
  InvitationCreated,
  ProjectRole,
} from '../types';
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  InfoBanner,
  InvitationStatusBadge,
  Input,
  PageHeader,
  RoleBadge,
  Select,
  Spinner,
  SuccessBanner,
} from '../components/ui';

export default function Invitations() {
  const { activeProject } = useProjects();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [delivery, setDelivery] = useState<EmailDelivery | null>(null);

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Exclude<ProjectRole, 'Admin'>>('Member');
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const project = activeProject;
  const projectId = project?.id;

  const loadInvitations = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);
    setError('');

    try {
      const data = await apiFetch<Invitation[]>(`/api/projects/${projectId}/invitations`);
      setInvitations(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadInvitations();
  }, [loadInvitations]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!projectId) return;

    setCreating(true);
    setActionError('');
    setNotice('');
    setDelivery(null);

    try {
      const result = await apiFetch<InvitationCreated>(`/api/projects/${projectId}/invitations`, {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), role }),
      });

      setEmail('');
      setDelivery(result.emailDelivery);
      setNotice(`Invitation created for ${result.invitation.email}.`);
      await loadInvitations();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (invitation: Invitation) => {
    if (!projectId) return;

    const confirmed = window.confirm(`Revoke the invitation for ${invitation.email}?`);
    if (!confirmed) return;

    setRevokingId(invitation.id);
    setActionError('');
    setNotice('');

    try {
      await apiFetch<void>(`/api/projects/${projectId}/invitations/${invitation.id}/revoke`, {
        method: 'POST',
      });
      await loadInvitations();
      setNotice(`Invitation for ${invitation.email} was revoked.`);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setRevokingId(null);
    }
  };

  if (!project) return null;

  return (
    <div>
      <PageHeader
        title="Invitations"
        description={`Invite Managers and Members to ${project.name}. Only the project Admin can send invitations.`}
      />

      <InfoBanner message="Invitation links are single-use and expire automatically. In development, the email is written to the backend email-outbox folder instead of being sent." />

      <ErrorBanner message={error} />
      <ErrorBanner message={actionError} />
      <SuccessBanner message={notice} />
      {delivery && (
        <InfoBanner message={delivery.message} />
      )}

      <Card className="mb-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Invite someone</h2>
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
          <Field label="Email address" htmlFor="invite-email">
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="person@example.com"
              required
            />
          </Field>
          <Field label="Role" htmlFor="invite-role">
            <Select
              id="invite-role"
              value={role}
              onChange={(event) => setRole(event.target.value as Exclude<ProjectRole, 'Admin'>)}
            >
              <option value="Manager">Manager</option>
              <option value="Member">Member</option>
            </Select>
          </Field>
          <Button type="submit" disabled={creating}>
            {creating ? 'Sending...' : 'Create invitation'}
          </Button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">
          Invitations can never grant the Admin role. Use administration transfer to change the project Admin.
        </p>
      </Card>

      <Card className="p-0">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-lg font-semibold text-foreground">Invitation history</h2>
        </div>

        {loading ? (
          <div className="p-5"><Spinner label="Loading invitations..." /></div>
        ) : invitations.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No invitations have been created for this project.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Invited by</th>
                  <th className="px-5 py-3">Created</th>
                  <th className="px-5 py-3">Expires</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invitations.map((invitation) => (
                  <tr key={invitation.id}>
                    <td className="px-5 py-3 font-medium text-foreground">{invitation.email}</td>
                    <td className="px-5 py-3"><RoleBadge role={invitation.role} /></td>
                    <td className="px-5 py-3"><InvitationStatusBadge status={invitation.status} /></td>
                    <td className="px-5 py-3 text-muted-foreground">{invitation.invitedByName}</td>
                    <td className="px-5 py-3 text-muted-foreground">{formatDateTime(invitation.createdAt)}</td>
                    <td className="px-5 py-3 text-muted-foreground">{formatDateTime(invitation.expiresAt)}</td>
                    <td className="px-5 py-3 text-right">
                      {invitation.status === 'Pending' ? (
                        <Button
                          variant="danger"
                          onClick={() => void handleRevoke(invitation)}
                          disabled={revokingId === invitation.id}
                          className="px-3 py-1.5 text-xs"
                        >
                          {revokingId === invitation.id ? 'Revoking...' : 'Revoke'}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground/60">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
