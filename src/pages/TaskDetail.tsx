import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, errorMessage, addWatcher, createChecklistItem, createDependency, createSubtask, deleteDependency, deleteSubtask, removeWatcher } from '../api';
import { useAuth } from '../auth';
import { useProjects } from '../projects';
import { formatDate, formatDateTime, fromDateInputValue, toDateInputValue } from '../format';
import type {
  ProjectMember,
  ProjectRole,
  TaskAssignment,
  TaskChecklistItem,
  TaskComment,
  TaskDependency,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TaskStatusHistory,
  TaskWatcher,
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

const allPriorities: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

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
  const [subtasks, setSubtasks] = useState<TaskItem[]>([]);
  const [checklist, setChecklist] = useState<TaskChecklistItem[]>([]);
  const [dependencies, setDependencies] = useState<TaskDependency[]>([]);
  const [watchers, setWatchers] = useState<TaskWatcher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('Medium');
  const [editEstimatedEffort, setEditEstimatedEffort] = useState<string>('');

  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const [newWatcherId, setNewWatcherId] = useState('');
  const [newDependsOnId, setNewDependsOnId] = useState('');
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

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
      const [loadedSubtasks, loadedChecklist, loadedDependencies, loadedWatchers] = await Promise.all([
        apiFetch<TaskItem[]>(`/api/tasks/${id}/subtasks`),
        apiFetch<TaskChecklistItem[]>(`/api/projects/${loaded.projectId}/tasks/${id}/checklist`),
        apiFetch<TaskDependency[]>(`/api/projects/${loaded.projectId}/tasks/${id}/dependencies`),
        apiFetch<TaskWatcher[]>(`/api/projects/${loaded.projectId}/tasks/${id}/watchers`),
      ]);

      setTask(loaded);
      setComments(loadedComments);
      setHistory(loadedHistory);
      setMembers(loadedMembers);
      setSubtasks(loadedSubtasks);
      setChecklist(loadedChecklist);
      setDependencies(loadedDependencies);
      setWatchers(loadedWatchers);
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
    setEditPriority(task.priority);
    setEditEstimatedEffort(task.estimatedEffort?.toString() ?? '');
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
          priority: editPriority,
          estimatedEffort: editEstimatedEffort ? parseInt(editEstimatedEffort, 10) : null,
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

  // Subtasks
  const handleCreateSubtask = async (event: FormEvent) => {
    event.preventDefault();
    if (!task) return;
    const title = newSubtaskTitle.trim();
    if (!title) return;

    setBusy(true);
    try {
      const created = await createSubtask(task.id, { title, description: null, dueDate: null });
      setSubtasks((prev) => [...prev, created]);
      setNewSubtaskTitle('');
      setNotice('Subtask created.');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    if (!window.confirm('Delete this subtask?')) return;
    setBusy(true);
    try {
      await deleteSubtask(subtaskId);
      setSubtasks((prev) => prev.filter((s) => s.id !== subtaskId));
      setNotice('Subtask deleted.');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Checklist
  const handleCreateChecklistItem = async (event: FormEvent) => {
    event.preventDefault();
    if (!task) return;
    const title = newChecklistTitle.trim();
    if (!title) return;

    setBusy(true);
    try {
      const created = await createChecklistItem(task.projectId, task.id, { title });
      setChecklist((prev) => [...prev, created]);
      setNewChecklistTitle('');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleChecklistItem = async (item: TaskChecklistItem) => {
    setBusy(true);
    try {
      const updated = await apiFetch<TaskChecklistItem>(`/api/projects/${task?.projectId}/tasks/${task?.id}/checklist/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ title: item.title, isCompleted: !item.isCompleted, sortOrder: item.sortOrder }),
      });
      setChecklist((prev) => prev.map((i) => i.id === updated.id ? updated : i));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteChecklistItem = async (itemId: string) => {
    if (!task) return;
    setBusy(true);
    try {
      await apiFetch<void>(`/api/projects/${task.projectId}/tasks/${task.id}/checklist/${itemId}`, { method: 'DELETE' });
      setChecklist((prev) => prev.filter((i) => i.id !== itemId));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Dependencies
  const handleCreateDependency = async (event: FormEvent) => {
    event.preventDefault();
    if (!task) return;
    const dependsOnId = newDependsOnId.trim();
    if (!dependsOnId) return;

    setBusy(true);
    try {
      const created = await createDependency(task.projectId, task.id, { dependsOnTaskId: dependsOnId });
      setDependencies((prev) => [...prev, created]);
      setNewDependsOnId('');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDependency = async (depId: string) => {
    if (!task) return;
    setBusy(true);
    try {
      await deleteDependency(task.projectId, task.id, depId);
      setDependencies((prev) => prev.filter((d) => d.id !== depId));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Watchers
  const handleAddWatcher = async (event: FormEvent) => {
    event.preventDefault();
    if (!task) return;
    const watcherId = newWatcherId.trim();
    if (!watcherId) return;

    setBusy(true);
    try {
      const created = await addWatcher(task.projectId, task.id, { userId: watcherId });
      setWatchers((prev) => [...prev, created]);
      setNewWatcherId('');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveWatcher = async (watcherId: string) => {
    if (!task) return;
    setBusy(true);
    try {
      await removeWatcher(task.projectId, task.id, watcherId);
      setWatchers((prev) => prev.filter((w) => w.id !== watcherId));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleArchive = async () => {
    if (!task) return;
    if (!window.confirm(`Archive task "${task.title}"?`)) return;
    void runAction(
      () => apiFetch<TaskItem>(`/api/tasks/${task.id}/archive`, { method: 'POST' }),
      'Task archived.',
    );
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

  const priorityStyles: Record<TaskPriority, string> = {
    Low: 'border-border bg-muted text-muted-foreground',
    Medium: 'border-foreground/15 bg-secondary text-foreground',
    High: 'border-foreground/20 bg-accent text-foreground',
    Urgent: 'border-destructive bg-destructive text-destructive-foreground',
  };

  const priorityLabels: Record<TaskPriority, string> = {
    Low: 'Low',
    Medium: 'Medium',
    High: 'High',
    Urgent: 'Urgent',
  };

  const incompleteChecklist = checklist.filter((i) => !i.isCompleted);
  const checklistProgress = checklist.length === 0 ? 0 : Math.round(((checklist.length - incompleteChecklist.length) / checklist.length) * 100);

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
            <div className="flex items-center gap-2">
              <TaskStatusBadge status={task.status} />
              <span className={`px-2 py-0.5 rounded text-xs font-medium border ${priorityStyles[task.priority]}`}>
                {priorityLabels[task.priority]}
              </span>
            </div>
            {canManage && !editing && (
              <Button variant="secondary" onClick={startEditing}>Edit</Button>
            )}
            {task.isArchived && canManage && (
              <Button variant="secondary" onClick={() => void runAction(() => apiFetch<TaskItem>(`/api/tasks/${task.id}/restore`, { method: 'POST' }), 'Task restored.')}>Restore</Button>
            )}
            {!task.isArchived && canManage && (
              <Button variant="danger" onClick={handleArchive}>Archive</Button>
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
                <Field label="Priority" htmlFor="edit-priority">
                  <select
                    id="edit-priority"
                    value={editPriority}
                    onChange={(event) => setEditPriority(event.target.value as TaskPriority)}
                    className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {allPriorities.map((p) => (
                      <option key={p} value={p}>{priorityLabels[p]}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Estimated effort" htmlFor="edit-estimated-effort" hint="Optional number (e.g. story points or hours).">
                  <Input
                    id="edit-estimated-effort"
                    type="number"
                    min="0"
                    value={editEstimatedEffort}
                    onChange={(event) => setEditEstimatedEffort(event.target.value)}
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
                  <div className="hidden md:block">
                    <dt className="text-muted-foreground">Created by</dt>
                    <dd className="font-medium text-foreground">{task.createdByName ?? 'Unknown'}</dd>
                  </div>
                  <div className="hidden md:block">
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="font-medium text-foreground">{formatDateTime(task.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Due date</dt>
                    <dd className="font-medium text-foreground">{formatDate(task.dueDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Priority</dt>
                    <dd className={`font-medium text-foreground ${priorityStyles[task.priority]}`}>{priorityLabels[task.priority]}</dd>
                  </div>
                  <div className="hidden md:block">
                    <dt className="text-muted-foreground">Estimated effort</dt>
                    <dd className="font-medium text-foreground">{task.estimatedEffort ?? '—'}</dd>
                  </div>
                  <div className="hidden md:block">
                    <dt className="text-muted-foreground">Completed</dt>
                    <dd className="font-medium text-foreground">{formatDateTime(task.completedAt)}</dd>
                  </div>
                </dl>
              </>
            )}
          </Card>

          {/* Subtasks */}
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-foreground">Subtasks ({subtasks.length})</h2>
            <form onSubmit={handleCreateSubtask} className="mb-4 flex gap-2">
              <Input
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                placeholder="Add a subtask..."
                className="flex-1 h-9 rounded-lg border border-input px-3 text-sm"
              />
              <Button type="submit" disabled={busy || !newSubtaskTitle.trim()}>Add</Button>
            </form>
            {subtasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No subtasks yet.</p>
            ) : (
              <ul className="space-y-2">
                {subtasks.map((subtask) => (
                  <li key={subtask.id} className="flex items-center gap-2 px-2 py-1 rounded-lg border border-border/50">
                    <input
                      type="checkbox"
                      checked={subtask.status === 'Completed'}
                      onChange={() => {
                        // Toggle subtask status via update
                      }}
                      disabled
                      className="h-4 w-4 rounded border-input text-primary"
                    />
                    <span className={`text-sm truncate ${subtask.status === 'Completed' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                      {subtask.title}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0 rounded ${priorityStyles[subtask.priority]}`}>
                      {priorityLabels[subtask.priority]}
                    </span>
                    <TaskStatusBadge status={subtask.status} />
                    <Button variant="ghost" onClick={() => handleDeleteSubtask(subtask.id)}>Delete</Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Checklist */}
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-foreground">Checklist ({checklistProgress}%)</h2>
            <form onSubmit={handleCreateChecklistItem} className="mb-4 flex gap-2">
              <Input
                value={newChecklistTitle}
                onChange={(e) => setNewChecklistTitle(e.target.value)}
                placeholder="Add a checklist item..."
                className="flex-1 h-9 rounded-lg border border-input px-3 text-sm"
              />
              <Button type="submit" disabled={busy || !newChecklistTitle.trim()}>Add</Button>
            </form>
            {checklist.length === 0 ? (
              <p className="text-sm text-muted-foreground">No checklist items yet.</p>
            ) : (
              <ul className="space-y-2">
                {checklist.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 px-2 py-1 rounded-lg border border-border/50">
                    <input
                      type="checkbox"
                      checked={item.isCompleted}
                      onChange={() => handleToggleChecklistItem(item)}
                      className="h-4 w-4 rounded border-input text-primary"
                    />
                    <span className={`text-sm ${item.isCompleted ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                      {item.title}
                    </span>
                    <Button variant="ghost" onClick={() => handleDeleteChecklistItem(item.id)}>Delete</Button>
                  </li>
                ))}
              </ul>
            )}
            {checklist.length > 0 && (
              <div className="mt-2 h-1 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${checklistProgress}%` }} />
              </div>
            )}
          </Card>

          {/* Comments */}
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

          {/* Dependencies */}
          <Card className="hidden md:block">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">Dependencies ({dependencies.length})</h2>
              {canManage && (
                <form onSubmit={handleCreateDependency} className="flex gap-2">
                  <Input
                    value={newDependsOnId}
                    onChange={(e) => setNewDependsOnId(e.target.value)}
                    placeholder="Depends on task ID..."
                    className="h-9 rounded-lg border border-input px-3 text-sm w-32"
                  />
                  <Button type="submit" disabled={busy || !newDependsOnId.trim()}>Add</Button>
                </form>
              )}
            </div>
            {dependencies.length === 0 ? (
              <p className="text-sm text-muted-foreground">No dependencies.</p>
            ) : (
              <ul className="space-y-2">
                {dependencies.map((dep) => (
                  <li key={dep.id} className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg border border-border/50">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-foreground">{dep.dependsOnTaskTitle}</span>
                      <TaskStatusBadge status={dep.dependsOnTaskStatus} />
                    </div>
                    {canManage && (
                      <Button variant="ghost" onClick={() => handleDeleteDependency(dep.id)}>Remove</Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Watchers */}
          <Card className="hidden md:block">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">Watchers ({watchers.length})</h2>
              {canManage && (
                <form onSubmit={handleAddWatcher} className="flex gap-2">
                  <Input
                    value={newWatcherId}
                    onChange={(e) => setNewWatcherId(e.target.value)}
                    placeholder="User ID..."
                    className="h-9 rounded-lg border border-input px-3 text-sm w-32"
                  />
                  <Button type="submit" disabled={busy || !newWatcherId.trim()}>Add</Button>
                </form>
              )}
            </div>
            {watchers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No watchers.</p>
            ) : (
              <ul className="space-y-2">
                {watchers.map((watcher) => (
                  <li key={watcher.id} className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg border border-border/50">
                    <span className="text-sm text-foreground">{watcher.fullName}</span>
                    <span className="text-xs text-muted-foreground">{watcher.email}</span>
                    {canManage && (
                      <Button variant="ghost" onClick={() => handleRemoveWatcher(watcher.id)}>Remove</Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Attachments */}
          <Card className="hidden md:block">
            <h2 className="mb-4 text-lg font-semibold text-foreground">Attachments ({task.attachments.length})</h2>
            {task.attachments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attachments yet.</p>
            ) : (
              <ul className="space-y-2">
                {task.attachments.map((att) => (
                  <li key={att.id} className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg border border-border/50">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-foreground">{att.fileName}</span>
                      <span className="text-xs text-muted-foreground">({att.contentType})</span>
                    </div>
                    <a
                      href={att.filePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline"
                    >
                      Download
                    </a>
                  </li>
                ))}
              </ul>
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

          <Card className="hidden md:block">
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
