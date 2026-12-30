import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, errorMessage } from '../api';
import { useAuth } from '../auth';
import { useProjects } from '../projects';
import { formatDateTime } from '../format';
import type { ProjectMember, ProjectRole } from '../types';
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  InfoBanner,
  PageHeader,
  RoleBadge,
  Select,
  Spinner,
  SuccessBanner,
} from '../components/ui';
import { Avatar, AvatarFallback } from '../components/ui/avatar';

export default function Members() {
  const { session } = useAuth();
  const { activeProject, refresh } = useProjects();
  const navigate = useNavigate();

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [newAdminUserId, setNewAdminUserId] = useState('');
  const [previousAdminRole, setPreviousAdminRole] = useState<Exclude<ProjectRole, 'Admin'>>('Manager');
  const [transferring, setTransferring] = useState(false);

  const project = activeProject;
  const projectId = project?.id;
  const isAdmin = project?.currentUserRole === 'Admin';

  const loadMembers = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);
    setError('');

    try {
      const data = await apiFetch<ProjectMember[]>(`/api/projects/${projectId}/members`);
      setMembers(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const eligibleNewAdmins = useMemo(
    () => members.filter((member) => member.userId !== session?.userId),
    [members, session?.userId],
  );

  const handleRoleChange = async (member: ProjectMember, role: ProjectRole) => {
    if (!projectId) return;

    const previousRole = member.role;
    setBusyUserId(member.userId);
    setActionError('');
    setNotice('');
    setMembers((current) => current.map((item) => (
      item.id === member.id ? { ...item, role } : item
    )));

    try {
      const updated = await apiFetch<ProjectMember>(`/api/projects/${projectId}/members/${member.userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setMembers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(`${updated.fullName} is now a ${updated.role}.`);
    } catch (err) {
      setMembers((current) => current.map((item) => (
        item.id === member.id ? { ...item, role: previousRole } : item
      )));
      setActionError(errorMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRemove = async (member: ProjectMember) => {
    if (!projectId) return;

    const confirmed = window.confirm(
      `Remove ${member.fullName} from ${project?.name}? Their active task assignments in this project will be ended.`,
    );
    if (!confirmed) return;

    setBusyUserId(member.userId);
    setActionError('');
    setNotice('');

    try {
      await apiFetch<void>(`/api/projects/${projectId}/members/${member.userId}`, { method: 'DELETE' });
      setMembers((current) => current.filter((item) => item.id !== member.id));
      setNotice(`${member.fullName} was removed from the project.`);
      await refresh();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleTransfer = async () => {
    if (!projectId || !newAdminUserId) return;

    const target = members.find((member) => member.userId === newAdminUserId);
    const confirmed = window.confirm(
      `Transfer project administration to ${target?.fullName ?? 'this member'}? You will become a ${previousAdminRole}.`,
    );
    if (!confirmed) return;

    setTransferring(true);
    setActionError('');
    setNotice('');

    try {
      await apiFetch<void>(`/api/projects/${projectId}/transfer-administration`, {
        method: 'POST',
        body: JSON.stringify({
          newAdminUserId,
          previousAdminRole,
        }),
      });

      setNewAdminUserId('');
      setNotice(`Administration transferred to ${target?.fullName ?? 'the selected member'}. You are now a ${previousAdminRole}.`);
      await refresh();
      await loadMembers();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setTransferring(false);
    }
  };

  if (!project) return null;

  return (
    <div>
      <PageHeader
        title="Members"
        description={`People with active access to ${project.name}.`}
        actions={isAdmin
          ? <Button onClick={() => navigate('/invitations')}>Invite people</Button>
          : undefined}
      />

      <ErrorBanner message={error} />
      <ErrorBanner message={actionError} />
      <SuccessBanner message={notice} />

      {!isAdmin && (
        <InfoBanner message="Only project Admins can change roles, remove members, or transfer administration. You can still see who is on the team." />
      )}

      <Card className="p-0">
        {loading ? (
          <div className="p-5"><Spinner label="Loading members..." /></div>
        ) : members.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No active members found.</p>
        ) : (
          <>
            {/* Mobile: member cards (necessary info only) */}
            <div className="md:hidden space-y-2">
              {members.map((member) => {
                const isSelf = member.userId === session?.userId;
                const isAdminMember = member.role === 'Admin';
                const isBusy = busyUserId === member.userId;

                return (
                  <div key={member.id} className="rounded-lg border border-border p-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3 gap-2">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-muted text-xs font-semibold text-muted-foreground">
                            {member.fullName
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            {member.fullName}
                            {isSelf && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
                          </p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                        {isAdmin && !isAdminMember ? (
                          <Select
                            value={member.role}
                            onChange={(event) => void handleRoleChange(
                              member,
                              event.target.value as ProjectRole,
                            )}
                            disabled={isBusy}
                            className="w-48 sm:w-auto"
                            aria-label={`Role for ${member.fullName}`}
                          >
                            <option value="Manager">Manager</option>
                            <option value="Member">Member</option>
                          </Select>
                        ) : (
                          <RoleBadge role={member.role} />
                        )}
                        {isAdmin && !isAdminMember && (
                          <Button
                            variant="danger"
                            onClick={() => void handleRemove(member)}
                            disabled={isBusy}
                            className="px-2.5 py-1 text-xs"
                          >
                            {isBusy ? 'Working...' : 'Remove'}
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 sm:mt-0 text-xs text-muted-foreground">
                      Joined {formatDateTime(member.joinedAt)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Desktop: members table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Joined</th>
                    {isAdmin && <th className="px-5 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {members.map((member) => {
                    const isSelf = member.userId === session?.userId;
                    const isAdminMember = member.role === 'Admin';
                    const isBusy = busyUserId === member.userId;

                    return (
                      <tr key={member.id}>
                        <td className="px-5 py-3">
                          <p className="font-medium text-foreground">
                            {member.fullName}
                            {isSelf && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
                          </p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </td>
                        <td className="px-5 py-3">
                          {isAdmin && !isAdminMember ? (
                            <Select
                              value={member.role}
                              onChange={(event) => void handleRoleChange(
                                member,
                                event.target.value as ProjectRole,
                              )}
                              disabled={isBusy}
                              className="w-36"
                              aria-label={`Role for ${member.fullName}`}
                            >
                              <option value="Manager">Manager</option>
                              <option value="Member">Member</option>
                            </Select>
                          ) : (
                            <RoleBadge role={member.role} />
                          )}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{formatDateTime(member.joinedAt)}</td>
                        {isAdmin && (
                          <td className="px-5 py-3 text-right">
                            {isAdminMember ? (
                              <span className="text-xs text-muted-foreground">Use administration transfer</span>
                            ) : (
                              <Button
                                variant="danger"
                                onClick={() => void handleRemove(member)}
                                disabled={isBusy}
                                className="px-3 py-1.5 text-xs"
                              >
                                {isBusy ? 'Working...' : 'Remove'}
                              </Button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {isAdmin && (
        <Card className="mt-6">
          <h2 className="text-lg font-semibold text-foreground">Transfer administration</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Every project must keep at least one Admin. Transfer administration to another active member
            and choose the role you will keep.
          </p>

          {eligibleNewAdmins.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Invite another person before you can transfer administration.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="New Admin" htmlFor="new-admin">
                <Select
                  id="new-admin"
                  value={newAdminUserId}
                  onChange={(event) => setNewAdminUserId(event.target.value)}
                >
                  <option value="">Select a member</option>
                  {eligibleNewAdmins.map((member) => (
                    <option key={member.id} value={member.userId}>
                      {member.fullName} ({member.role})
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Your role after transfer" htmlFor="previous-admin-role">
                <Select
                  id="previous-admin-role"
                  value={previousAdminRole}
                  onChange={(event) => setPreviousAdminRole(
                    event.target.value as Exclude<ProjectRole, 'Admin'>,
                  )}
                >
                  <option value="Manager">Manager</option>
                  <option value="Member">Member</option>
                </Select>
              </Field>
              <div className="sm:col-span-2 flex justify-end">
                <Button onClick={() => void handleTransfer()} disabled={transferring || !newAdminUserId}>
                  {transferring ? 'Transferring...' : 'Transfer administration'}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
