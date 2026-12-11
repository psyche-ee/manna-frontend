import { useCallback, useEffect, useState } from 'react';
import { apiFetch, errorMessage } from '../api';
import { useProjects } from '../projects';
import { formatDateTime } from '../format';
import type { ProjectActivity } from '../types';
import {
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
} from '../components/ui';

export default function Activity() {
  const { activeProject } = useProjects();
  const [activity, setActivity] = useState<ProjectActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const project = activeProject;
  const projectId = project?.id;

  const loadActivity = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);
    setError('');

    try {
      const data = await apiFetch<ProjectActivity[]>(`/api/projects/${projectId}/activity`);
      setActivity(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  if (!project) return null;

  return (
    <div>
      <PageHeader
        title="Activity"
        description={`Recent project activity in ${project.name}. Visible to Admins and Managers.`}
      />

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading activity..." />
      ) : activity.length === 0 ? (
        <EmptyState
          title="No activity yet"
          description="Project changes, task updates, and membership changes will appear here."
        />
      ) : (
        <Card>
          <ol className="space-y-4">
            {activity.map((entry) => (
              <li key={entry.id} className="relative border-l-2 border-primary/20 pl-4">
                <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-primary" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    {entry.userName ?? 'System'}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</p>
                </div>
                <p className="mt-1 text-sm text-foreground/80">
                  {entry.details ?? entry.action}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground/60">{entry.action}</p>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}
