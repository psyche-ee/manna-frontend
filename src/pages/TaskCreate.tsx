import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, errorMessage } from '../api';
import { useProjects } from '../projects';
import { fromDateInputValue } from '../format';
import type { ProjectMember, TaskItem } from '../types';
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

export default function TaskCreate() {
  const navigate = useNavigate();
  const { activeProject, refresh } = useProjects();

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [membersError, setMembersError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const project = activeProject;
  const projectId = project?.id;

  useEffect(() => {
    if (!projectId) return;

    let cancelled = false;
    setLoadingMembers(true);
    setMembersError('');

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

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const toggleAssignee = (userId: string) => {
    setSelectedUserIds((previous) => (previous.includes(userId)
      ? previous.filter((value) => value !== userId)
      : [...previous, userId]));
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
          assigneeIds: selectedUserIds,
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
        description={`Add a task to ${project.name}. Assignments are optional and can be changed later.`}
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
