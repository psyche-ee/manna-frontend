import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, errorMessage } from '../api';
import { useAuth } from '../auth';
import { useProjects } from '../projects';
import { formatDate, formatDateTime, fromDateInputValue, toDateInputValue } from '../format';
import type {
  ProjectMember,
  ProjectRole,
  TaskAssignment,
  TaskComment,
  TaskItem,
  TaskStatus,
  TaskStatusHistory,
} from '../types';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Input,
  PageHeader,
  Spinner,
  SuccessBanner,
  TaskStatusBadge,
  Textarea,
  taskStatusLabel,
} from '../components/ui';

const taskTransitions: Record<TaskStatus, TaskStatus[]> = {
  Pending: ['InProgress', 'Blocked', 'Cancelled'],
  InProgress: ['ForReview', 'Blocked', 'Cancelled'],
  ForReview: ['InProgress', 'Completed', 'Blocked', 'Cancelled'],
  Blocked: ['InProgress', 'Cancelled'],
  Completed: ['InProgress'],
  Cancelled: ['Pending'],
};

const assignmentTransitions: Record<TaskStatus, TaskStatus[]> = {
  Pending: ['InProgress', 'Blocked', 'Cancelled'],
  InProgress: ['ForReview', 'Blocked', 'Cancelled'],
  ForReview: ['Completed', 'InProgress', 'Blocked', 'Cancelled'],
  Blocked: ['InProgress', 'Cancelled'],
  Completed: ['InProgress'],
  Cancelled: ['Pending'],
};

const memberAssignmentTargets: TaskStatus[] = ['Pending', 'InProgress', 'ForReview', 'Blocked'];

function canManageRole(role: ProjectRole | undefined): boolean {
  return role === 'Admin' || role === 'Manager';
}

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const { session } = useAuth();
  const { activeProject } = useProjects();

  const [task, setTask] = useState<TaskItem | null>(null);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [history, setHistory] = useState<TaskStatusHistory[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDueDate, setEditDueDate] = useState('');

  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const [commentText, setCommentText] = useState('');

  const loadTask = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError('');

    try {
      const loaded = await apiFetch<TaskItem>(`/api/tasks/${id}`);
      const [loadedComments, loadedHistory, loadedMembers] = await Promise.all([
        apiFetch<TaskComment[]>(`/api/tasks/${id}/comments`),
        apiFetch<TaskStatusHistory[]>(`/api/tasks/${id}/status-history`),
        apiFetch<ProjectMember[]>(`/api/projects/${loaded.projectId}/members`),
      ]);

      setTask(loaded);
      setComments(loadedComments);
      setHistory(loadedHistory);
      setMembers(loadedMembers);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadTask();
  }, [loadTask]);

  const refreshHistory = useCallback(async () => {
    if (!id) return;
    const loadedHistory = await apiFetch<TaskStatusHistory[]>(`/api/tasks/${id}/status-history`);
    setHistory(loadedHistory);
  }, [id]);

  const myMembership = useMemo(
    () => members.find((member) => member.userId === session?.userId) ?? null,
    [members, session?.userId],
  );

  const role = myMembership?.role
    ?? (task && activeProject?.id === task.projectId ? activeProject.currentUserRole : undefined);
  const canManage = canManageRole(role);

  const activeAssignments = useMemo(
    () => task?.assignments.filter((assignment) => assignment.endedAt === null) ?? [],
    [task],
  );
  const endedAssignments = useMemo(
    () => task?.assignments.filter((assignment) => assignment.endedAt !== null) ?? [],
    [task],
  );
  const myAssignment = activeAssignments.find((assignment) => assignment.userId === session?.userId);

  const runAction = async (action: () => Promise<TaskItem>, message: string) => {
    setBusy(true);
    setActionError('');
    setNotice('');

    try {
      const updated = await action();
      setTask(updated);
      await refreshHistory();
      setNotice(message);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleTaskStatusChange = (status: TaskStatus) => {
    if (!task) return;
    void runAction(
      () => apiFetch<TaskItem>(`/api/tasks/${task.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      }),
      `Task moved to ${taskStatusLabel(status)}.`,
    );
  };

  const handleApprove = () => {
    if (!task) return;
    void runAction(
      () => apiFetch<TaskItem>(`/api/tasks/${task.id}/approve`, { method: 'POST' }),
      'Task approved and completed.',
    );
  };

  const handleSubmitForReview = () => {
    if (!task) return;
    void runAction(
      () => apiFetch<TaskItem>(`/api/tasks/${task.id}/submit-for-review`, { method: 'POST' }),
      'Task submitted for review.',
    );
  };

  const handleAssignmentStatus = (assignment: TaskAssignment, status: TaskStatus) => {
    if (!task) return;
    void runAction(
      () => apiFetch<TaskItem>(`/api/tasks/${task.id}/assignments/${assignment.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
      `${assignment.fullName}'s assignment moved to ${taskStatusLabel(status)}.`,
    );
  };

  const startEditing = () => {
    if (!task) return;
    setEditTitle(task.title);
    setEditDescription(task.description ?? '');
    setEditDueDate(toDateInputValue(task.dueDate));
    setEditing(true);
  };

  const handleSaveTask = async (event: FormEvent) => {
    event.preventDefault();
    if (!task) return;

    setBusy(true);
    setActionError('');
    setNotice('');

    try {
      const updated = await apiFetch<TaskItem>(`/api/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim() ? editDescription.trim() : null,
          dueDate: fromDateInputValue(editDueDate),
        }),
      });
      setTask(updated);
      setEditing(false);
      setNotice('Task details updated.');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const openAssignments = () => {
    setSelectedUserIds(activeAssignments.map((assignment) => assignment.userId));
    setAssignOpen(true);
  };

  const toggleAssignee = (userId: string) => {
    setSelectedUserIds((previous) => (previous.includes(userId)
      ? previous.filter((value) => value !== userId)
      : [...previous, userId]));
  };

  const handleSaveAssignments = async () => {
    if (!task) return;

    const removed = activeAssignments.filter((assignment) => !selectedUserIds.includes(assignment.userId));
    if (removed.length > 0) {
      const names = removed.map((assignment) => assignment.fullName).join(', ');
      const confirmed = window.confirm(
        `Remove ${names} from this task? Their assignment history will be preserved but their work on this task will end.`,
      );
      if (!confirmed) return;
    }

    setBusy(true);
    setActionError('');
    setNotice('');

    try {
      const updated = await apiFetch<TaskItem>(`/api/tasks/${task.id}/assign`, {
        method: 'PUT',
        body: JSON.stringify({ userIds: selectedUserIds }),
      });
      setTask(updated);
      setAssignOpen(false);
      setNotice('Assignments updated.');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAddComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!task) return;

    const content = commentText.trim();
    if (!content) return;

    setBusy(true);
    setActionError('');
    setNotice('');

    try {
      const created = await apiFetch<TaskComment>(`/api/tasks/${task.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setComments((previous) => [...previous, created]);
      setCommentText('');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!id) {
    return <ErrorBanner message="Task not found." />;
  }

  if (loading) {
    return <Spinner label="Loading task..." />;
  }

  if (!task) {
    return (
      <div>
        <ErrorBanner message={error || 'Task not found.'} />
        <Link to="/tasks" className="text-sm font-medium text-primary hover:underline">Back to tasks</Link>
      </div>
    );
  }

  const taskStatusOptions = [task.status, ...taskTransitions[task.status]];

  return (
    <div>
      <div className="mb-3">
        <Link to="/tasks" className="text-sm font-medium text-primary hover:underline">← Back to tasks</Link>
      </div>

      <PageHeader
        title={task.title}
        description={`Task in ${activeProject?.id === task.projectId ? activeProject.name : 'this project'}`}
        actions={(
          <div className="flex items-center gap-2">
            <TaskStatusBadge status={task.status} />
            {canManage && !editing && (
              <Button variant="secondary" onClick={startEditing}>Edit</Button>
            )}
          </div>
        )}
      />

      <ErrorBanner message={error} />
      <ErrorBanner message={actionError} />
      <SuccessBanner message={notice} />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-foreground">Task details</h2>

            {editing ? (
              <form onSubmit={handleSaveTask} className="space-y-4">
                <Field label="Title" htmlFor="edit-title">
                  <Input
                    id="edit-title"
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    maxLength={300}
                    required
                  />
                </Field>
                <Field label="Description" htmlFor="edit-description">
                  <Textarea
                    id="edit-description"
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                    maxLength={4000}
                  />
                </Field>
                <Field label="Due date" htmlFor="edit-due-date">
                  <Input
                    id="edit-due-date"
                    type="date"
                    value={editDueDate}
                    onChange={(event) => setEditDueDate(event.target.value)}
                  />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
                  <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</Button>
                </div>
              </form>
            ) : (
              <>
                <p className="whitespace-pre-wrap text-sm text-foreground/80">
                  {task.description || 'No description provided.'}
                </p>
                <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Created by</dt>
                    <dd className="font-medium text-foreground">{task.createdByName ?? 'Unknown'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="font-medium text-foreground">{formatDateTime(task.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Due date</dt>
                    <dd className="font-medium text-foreground">{formatDate(task.dueDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Completed</dt>
                    <dd className="font-medium text-foreground">{formatDateTime(task.completedAt)}</dd>
                  </div>
                </dl>
              </>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 text-lg font-semibold text-foreground">Comments</h2>

            {comments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No comments yet. Start the conversation below.</p>
            ) : (
              <ul className="space-y-4">
                {comments.map((comment) => (
                  <li key={comment.id} className="rounded-lg bg-bg-soft px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">{comment.fullName}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(comment.createdAt)}</p>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/80">{comment.content}</p>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddComment} className="mt-5 space-y-3">
              <Field label="Add a comment" htmlFor="comment-content">
                <Textarea
                  id="comment-content"
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  maxLength={4000}
                  placeholder="Share an update or ask a question..."
                />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" disabled={busy || commentText.trim().length === 0}>
                  Post comment
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-foreground">Workflow</h2>

            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">Current status</span>
              <TaskStatusBadge status={task.status} />
            </div>

            {canManage && (
              <Field label="Change task status" htmlFor="task-status" hint="Only valid transitions are shown.">
                <select
                  id="task-status"
                  value={task.status}
                  onChange={(event) => handleTaskStatusChange(event.target.value as TaskStatus)}
                  disabled={busy}
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-muted disabled:opacity-50"
                >
                  {taskStatusOptions.map((status) => (
                    <option key={status} value={status}>{taskStatusLabel(status)}</option>
                  ))}
                </select>
              </Field>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {canManage && task.status === 'ForReview' && (
                <Button onClick={handleApprove} disabled={busy}>Approve task</Button>
              )}
              {(canManage || (myAssignment && myAssignment.status !== 'ForReview'))
                && task.status !== 'Completed'
                && task.status !== 'Cancelled'
                && task.status !== 'ForReview' && (
                  <Button variant="secondary" onClick={handleSubmitForReview} disabled={busy}>
                    Submit for review
                  </Button>
                )}
            </div>

            {!canManage && myAssignment && (
              <p className="mt-4 text-xs text-muted-foreground">
                You can update your own assignment status and submit your work for review.
              </p>
            )}
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">Assignments</h2>
              {canManage && !assignOpen && (
                <Button variant="secondary" onClick={openAssignments}>Manage</Button>
              )}
            </div>

            {activeAssignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active assignees.</p>
            ) : (
              <ul className="space-y-3">
                {activeAssignments.map((assignment) => {
                  const isMine = assignment.userId === session?.userId;
                  const editable = canManage || isMine;
                  const options = canManage
                    ? [assignment.status, ...assignmentTransitions[assignment.status]]
                    : [assignment.status, ...assignmentTransitions[assignment.status]
                      .filter((status) => memberAssignmentTargets.includes(status))];

                  return (
                    <li key={assignment.id} className="rounded-lg border border-border px-3 py-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {assignment.fullName}
                          {isMine && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}
                        </p>
                        {editable ? (
                          <select
                            value={assignment.status}
                            onChange={(event) => handleAssignmentStatus(assignment, event.target.value as TaskStatus)}
                            disabled={busy}
                            aria-label={`Status for ${assignment.fullName}`}
                            className="rounded-lg border border-input bg-transparent px-2 py-1 text-xs text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-muted disabled:opacity-50"
                          >
                            {options.map((status) => (
                              <option key={status} value={status}>{taskStatusLabel(status)}</option>
                            ))}
                          </select>
                        ) : (
                          <TaskStatusBadge status={assignment.status} />
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Assigned {formatDateTime(assignment.assignedAt)}
                      </p>
                      {assignment.responsibility && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Responsibility: {assignment.responsibility}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {assignOpen && canManage && (
              <div className="mt-4 rounded-lg border border-dashed border-input p-3">
                <p className="mb-2 text-sm font-medium text-foreground">Select active project members</p>
                {members.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No active members available.</p>
                ) : (
                  <ul className="space-y-2">
                    {members.map((member) => (
                      <li key={member.id}>
                        <label className="flex items-center gap-2 text-sm text-foreground/80">
                          <input
                            type="checkbox"
                            checked={selectedUserIds.includes(member.userId)}
                            onChange={() => toggleAssignee(member.userId)}
                          />
                          <span>{member.fullName}</span>
                          <span className="text-xs text-muted-foreground">({member.role})</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setAssignOpen(false)}>Cancel</Button>
                  <Button onClick={handleSaveAssignments} disabled={busy}>
                    {busy ? 'Saving...' : 'Save assignees'}
                  </Button>
                </div>
              </div>
            )}

            {endedAssignments.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-foreground/80">
                  Assignment history ({endedAssignments.length})
                </summary>
                <ul className="mt-3 space-y-2">
                  {endedAssignments.map((assignment) => (
                    <li key={assignment.id} className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-foreground">{assignment.fullName}</span>
                        <TaskStatusBadge status={assignment.status} />
                      </div>
                      <p className="mt-1">
                        {formatDateTime(assignment.assignedAt)} → {formatDateTime(assignment.endedAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 text-lg font-semibold text-foreground">Status history</h2>
            {history.length === 0 ? (
              <EmptyState title="No status changes yet" description="Status changes will appear here." />
            ) : (
              <ul className="space-y-3">
                {history.map((entry) => (
                  <li key={entry.id} className="rounded-lg bg-bg-soft px-3 py-2">
                    <p className="text-sm text-foreground">
                      {taskStatusLabel(entry.oldStatus)} → {taskStatusLabel(entry.newStatus)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {entry.changedByName ?? 'Unknown'} · {formatDateTime(entry.changedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
