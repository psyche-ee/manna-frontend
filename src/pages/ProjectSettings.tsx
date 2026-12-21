import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, errorMessage } from '../api';
import { useProjects } from '../projects';
import { formatDateTime } from '../format';
import type { ProjectSummary } from '../types';
import {
  Button,
  Card,
  ErrorBanner,
  Field,
  Input,
  PageHeader,
  RoleBadge,
  SuccessBanner,
  Textarea,
} from '../components/ui';

export default function ProjectSettings() {
  const { activeProject, refresh, archiveProject } = useProjects();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const project = activeProject;
  const projectId = project?.id;

  useEffect(() => {
    if (!activeProject) return;
    setName(activeProject.name);
    setDescription(activeProject.description ?? '');
  }, [activeProject]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!projectId) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await apiFetch<ProjectSummary>(`/api/projects/${projectId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() ? description.trim() : null,
        }),
      });
      await refresh();
      setNotice('Project settings saved.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!projectId || !project) return;

    const confirmed = window.confirm(
      `Archive ${project.name}? The project will be hidden from the project switcher. Tasks, comments, and history are retained.`,
    );
    if (!confirmed) return;

    setArchiving(true);
    setError('');
    setNotice('');

    try {
      await archiveProject(projectId);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setArchiving(false);
    }
  };

  if (!project) return null;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Project settings"
        description={`Manage ${project.name}. Only the project Admin can change these settings.`}
      />

      <ErrorBanner message={error} />
      <SuccessBanner message={notice} />

      <Card className="mb-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Project details</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Project name" htmlFor="settings-name">
            <Input
              id="settings-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={200}
              required
            />
          </Field>
          <Field label="Description" htmlFor="settings-description">
            <Textarea
              id="settings-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={2000}
            />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="mb-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Project information</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Your role</dt>
            <dd className="mt-1"><RoleBadge role={project.currentUserRole} /></dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Active members</dt>
            <dd className="mt-1 font-medium text-foreground">{project.activeMemberCount}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Tasks</dt>
            <dd className="mt-1 font-medium text-foreground">{project.taskCount}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Created</dt>
            <dd className="mt-1 font-medium text-foreground">{formatDateTime(project.createdAt)}</dd>
          </div>
        </dl>
      </Card>

      <Card className="ring-red-200 dark:ring-red-500/30">
        <h2 className="text-lg font-semibold text-red-700 dark:text-red-300">Danger zone</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Archiving hides the project from the project switcher. It does not delete tasks, comments,
          assignments, or activity history.
        </p>
        <div className="mt-4">
          <Button variant="danger" onClick={() => void handleArchive()} disabled={archiving}>
            {archiving ? 'Archiving...' : 'Archive project'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
