import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ListChecks, ShieldCheck, Users } from 'lucide-react';
import { apiFetch, errorMessage } from '../api';
import { useProjects } from '../projects';
import { formatDate } from '../format';
import type { TaskItem, TaskPage, TaskStatus } from '../types';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  RoleBadge,
  Spinner,
  TaskStatusBadge,
} from '../components/ui';

const statusOrder: TaskStatus[] = [
  'Pending',
  'InProgress',
  'ForReview',
  'Blocked',
  'Completed',
  'Cancelled',
];

export default function ProjectDashboard() {
  const navigate = useNavigate();
  const { activeProject } = useProjects();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const project = activeProject;

  useEffect(() => {
    if (!project) return;

    let cancelled = false;
    setLoading(true);
    setError('');

    apiFetch<TaskPage>(`/api/projects/${project.id}/tasks`)
      .then((data) => {
        if (!cancelled) setTasks(data.items);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [project]);

  if (!project) return null;

  const canManage = project.currentUserRole === 'Admin' || project.currentUserRole === 'Manager';
  const isAdmin = project.currentUserRole === 'Admin';
  const counts = statusOrder.map((status) => ({
    status,
    count: tasks.filter((task) => task.status === status).length,
  }));
  const recentTasks = tasks.slice(0, 5);

  return (
    <div>
      <PageHeader
        title={project.name}
        description={project.description ?? 'Project overview and quick actions.'}
        actions={(
          <>
            {canManage && (
              <Button onClick={() => navigate('/tasks?create=1')}>New task</Button>
            )}
            {isAdmin && (
              <Button variant="secondary" onClick={() => navigate('/invitations')}>
                Invite people
              </Button>
            )}
          </>
        )}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="flex flex-row items-center gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Your role</p>
            <div className="mt-1"><RoleBadge role={project.currentUserRole} /></div>
          </div>
        </Card>
        <Card className="flex flex-row items-center gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
            <Users className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Active members</p>
            <p className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground">{project.activeMemberCount}</p>
          </div>
        </Card>
        <Card className="flex flex-row items-center gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <ListChecks className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Tasks</p>
            <p className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground">{project.taskCount}</p>
          </div>
        </Card>
      </div>

      <ErrorBanner message={error} />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Recent tasks</h2>
            <Link to="/tasks" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          </div>

          {loading ? (
            <Spinner label="Loading tasks..." />
          ) : recentTasks.length === 0 ? (
            <EmptyState
              title="No tasks yet"
              description={canManage
                ? 'Create the first task and assign it to a project member.'
                : 'There are no tasks in this project yet.'}
              action={canManage ? <Button onClick={() => navigate('/tasks?create=1')}>Create task</Button> : undefined}
            />
          ) : (
            <ul className="divide-y divide-border">
              {recentTasks.map((task) => (
                <li key={task.id} className="py-3">
                  <Link to={`/tasks/${task.id}`} className="flex flex-wrap items-center justify-between gap-2 hover:text-primary">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{task.title}</p>
                      <p className="text-xs text-muted-foreground">Created {formatDate(task.createdAt)}</p>
                    </div>
                    <TaskStatusBadge status={task.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold text-foreground">Status breakdown</h2>
          <dl className="space-y-3">
            {counts.map(({ status, count }) => (
              <div key={status} className="flex items-center justify-between gap-3">
                <dt><TaskStatusBadge status={status} /></dt>
                <dd className="text-sm font-semibold text-foreground">{count}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </div>
  );
}
