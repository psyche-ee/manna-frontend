import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, errorMessage, getLabels } from '../api';
import { useProjects } from '../projects';
import { fromDateInputValue } from '../format';
import type { ProjectMember, TaskItem, TaskPriority } from '../types';
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  Input,
  PageHeader,
  Spinner,
  Textarea,
} from '../components/ui';

const allPriorities: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export default function TaskCreate() {
  const navigate = useNavigate();
  const { activeProject, refresh } = useProjects();

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [labels, setLabels] = useState<{ id: string; name: string; color: string }[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [loadingLabels, setLoadingLabels] = useState(true);
  const [membersError, setMembersError] = useState('');
  const [labelsError, setLabelsError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [estimatedEffort, setEstimatedEffort] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [dependsOnTaskIds, setDependsOnTaskIds] = useState<string[]>([]);

  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const project = activeProject;
  const projectId = project?.id;

  useEffect(() => {
    if (!projectId) return;

    let cancelled = false;
    setLoadingMembers(true);
    setLoadingLabels(true);
    setMembersError('');
    setLabelsError('');

    apiFetch<ProjectMember[]>(`/api/projects/${projectId}/members`)
      .then((loadedMembers) => {
        if (!cancelled) setMembers(loadedMembers);
      })
      .catch((err) => {
        if (!cancelled) setMembersError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingMembers(false);
      });

    getLabels(projectId)
      .then((loadedLabels) => {
        if (!cancelled) setLabels(loadedLabels.map((l) => ({ id: l.id, name: l.name, color: l.color })));
      })
      .catch((err) => {
        if (!cancelled) setLabelsError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingLabels(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const toggleAssignee = (userId: string) => {
    setSelectedUserIds((previous) => (previous.includes(userId)
      ? previous.filter((value) => value !== userId)
      : [...previous, userId]));
  };

  const toggleLabel = (labelId: string) => {
    setSelectedLabelIds((previous) => (previous.includes(labelId)
      ? previous.filter((value) => value !== labelId)
      : [...previous, labelId]));
  };

  const toggleDependency = (taskId: string) => {
    setDependsOnTaskIds((previous) => (previous.includes(taskId)
      ? previous.filter((value) => value !== taskId)
      : [...previous, taskId]));
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!projectId) return;

    setCreating(true);
    setCreateError('');

    try {
      const created = await apiFetch<TaskItem>(`/api/projects/${projectId}/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() ? description.trim() : null,
          dueDate: fromDateInputValue(dueDate),
          priority,
          estimatedEffort: estimatedEffort ? parseInt(estimatedEffort, 10) : null,
          assigneeIds: selectedUserIds,
          labelIds: selectedLabelIds,
          dependsOnTaskIds,
        }),
      });

      await refresh();
      navigate(`/tasks/${created.id}`, { replace: true });
    } catch (err) {
      setCreateError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  if (!project) return null;

  return (
    <div>
      <div className="mb-3">
        <Link to="/tasks" className="text-sm font-medium text-primary hover:underline">
          ← Back to tasks
        </Link>
      </div>

      <PageHeader
        title="Create task"
        description={`Add a task to ${project.name}. Assignments, labels, and dependencies are optional.`}
      />

      <ErrorBanner message={createError} />

      <form onSubmit={handleCreate}>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-foreground">Task details</h2>

            <div className="space-y-4">
              <Field label="Title" htmlFor="task-title">
                <Input
                  id="task-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={300}
                  placeholder="What needs to be done?"
                  required
                />
              </Field>

              <Field label="Description" htmlFor="task-description" hint="Optional details or acceptance criteria.">
                <Textarea
                  id="task-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={4000}
                  placeholder="Add context for the team"
                />
              </Field>

              <Field label="Due date" htmlFor="task-due-date" hint="Optional.">
                <Input
                  id="task-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                />
              </Field>

              <Field label="Priority" htmlFor="task-priority">
                <select
                  id="task-priority"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as TaskPriority)}
                  className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {allPriorities.map((p) => (
                    <option key={p} value={p}>{p === 'Low' ? 'Low' : p === 'Medium' ? 'Medium' : p === 'High' ? 'High' : 'Urgent'}</option>
                  ))}
                </select>
              </Field>

              <Field label="Estimated effort" htmlFor="task-estimated-effort" hint="Optional number (e.g. story points or hours).">
                <Input
                  id="task-estimated-effort"
                  type="number"
                  min="0"
                  value={estimatedEffort}
                  onChange={(event) => setEstimatedEffort(event.target.value)}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-foreground">Assign members</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Optional. You can update assignments from the task page later.
              </p>
            </div>

            {loadingMembers ? (
              <Spinner label="Loading members..." />
            ) : membersError ? (
              <ErrorBanner message={membersError} />
            ) : members.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active members available.</p>
            ) : (
              <>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">Active project members</p>
                  <span className="text-xs text-muted-foreground">
                    {selectedUserIds.length} selected
                  </span>
                </div>
                <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
                  {members.map((member) => (
                    <li key={member.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border px-3 py-2 transition-colors hover:bg-muted/40">
                        <input
                          type="checkbox"
                          checked={selectedUserIds.includes(member.userId)}
                          onChange={() => toggleAssignee(member.userId)}
                          className="mt-0.5 h-4 w-4 rounded border-input text-primary focus:ring-ring/40"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {member.fullName}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {member.email} · {member.role}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Card>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-foreground">Labels</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Optional. Categorize this task with project labels.
              </p>
            </div>

            {loadingLabels ? (
              <Spinner label="Loading labels..." />
            ) : labelsError ? (
              <ErrorBanner message={labelsError} />
            ) : labels.length === 0 ? (
              <p className="text-sm text-muted-foreground">No labels defined for this project yet.</p>
            ) : (
              <div className="space-y-2">
                {labels.map((label) => (
                  <label
                    key={label.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 transition-colors hover:bg-muted/40"
                  >
                    <input
                      type="checkbox"
                      checked={selectedLabelIds.includes(label.id)}
                      onChange={() => toggleLabel(label.id)}
                      className="h-4 w-4 rounded border-input text-primary focus:ring-ring/40"
                    />
                    <span
                      className="text-sm font-medium text-foreground"
                      style={{ color: label.color }}
                    >
                      {label.name}
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {selectedLabelIds.filter((id) => id === label.id).length > 0 ? 'Selected' : ''}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-foreground">Dependencies</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Optional. Select tasks this task depends on (enter task IDs).
              </p>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value=""
                onChange={(e) => {
                  const id = e.target.value.trim();
                  if (id && !dependsOnTaskIds.includes(id)) {
                    setDependsOnTaskIds([...dependsOnTaskIds, id]);
                  }
                }}
                placeholder="Enter task ID and press Enter..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const id = e.currentTarget.value.trim();
                    if (id && !dependsOnTaskIds.includes(id)) {
                      setDependsOnTaskIds([...dependsOnTaskIds, id]);
                    }
                    e.currentTarget.value = '';
                  }
                }}
                className="w-full rounded-lg border border-input px-3 py-2 text-sm"
              />
              {dependsOnTaskIds.length > 0 && (
                <ul className="space-y-1 mt-2 max-h-40 overflow-y-auto">
                  {dependsOnTaskIds.map((depId) => (
                    <li key={depId} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-muted/50 text-sm">
                      <span>{depId}</span>
                      <Button variant="ghost" onClick={() => toggleDependency(depId)}>Remove</Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => navigate('/tasks')}>
            Cancel
          </Button>
          <Button type="submit" disabled={creating || title.trim().length === 0}>
            {creating ? 'Creating...' : 'Create task'}
          </Button>
        </div>
      </form>
    </div>
  );
}
