import { useEffect, useState } from 'react';
import { useProjects } from '../projects';
import { apiFetch, errorMessage } from '../api';
import { formatDate } from '../format';
import type { TaskItem, TaskStatus } from '../types';
import {
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
  TaskStatusBadge,
} from '../components/ui';

const statusColors: Record<TaskStatus, string> = {
  Pending: 'border-border bg-muted text-muted-foreground',
  InProgress: 'border-foreground/15 bg-secondary text-foreground',
  ForReview: 'border-foreground/20 bg-accent text-foreground',
  Blocked: 'border-foreground/30 bg-foreground/10 text-foreground',
  Completed: 'border-primary/20 bg-primary text-primary-foreground',
  Cancelled: 'border-border bg-transparent text-muted-foreground',
};

interface StatCard {
  title: string;
  value: string | number;
  subtitle: string;
  color: string;
}

export default function ProjectDashboard() {
  const { activeProject } = useProjects();

  const [report, setReport] = useState<{
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    blockedTasks: number;
    completionRate: number;
    tasksByStatus: Record<string, number>;
    tasksByPriority: Record<string, number>;
    recentlyCompleted: TaskItem[];
    overdue: TaskItem[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const project = activeProject;
  const projectId = project?.id;

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    apiFetch<{
      totalTasks: number;
      completedTasks: number;
      inProgressTasks: number;
      overdueTasks: number;
      blockedTasks: number;
      completionRate: number;
      tasksByStatus: Record<string, number>;
      tasksByPriority: Record<string, number>;
      recentlyCompleted: TaskItem[];
      overdue: TaskItem[];
    }>(`/api/projects/${projectId}/tasks/report`)
      .then(setReport)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [projectId]);

  if (!project) return null;
  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) return <ErrorBanner message={error} />;
  if (!report) return <EmptyState title="No data" description="Unable to load project report." />;

  const statCards: StatCard[] = [
    {
      title: 'Total tasks',
      value: report.totalTasks,
      subtitle: 'Active tasks in this project',
      color: 'border-border bg-muted text-muted-foreground',
    },
    {
      title: 'Completed',
      value: report.completedTasks,
      subtitle: 'Finished and approved',
      color: 'border-primary/20 bg-primary text-primary-foreground',
    },
    {
      title: 'In progress',
      value: report.inProgressTasks,
      subtitle: 'Currently being worked on',
      color: 'border-foreground/15 bg-secondary text-foreground',
    },
    {
      title: 'Overdue',
      value: report.overdueTasks,
      subtitle: 'Past due date and not completed',
      color: 'border-destructive bg-destructive text-destructive-foreground',
    },
    {
      title: 'Blocked',
      value: report.blockedTasks,
      subtitle: 'Blocked and waiting',
      color: 'border-foreground/30 bg-foreground/10 text-foreground',
    },
    {
      title: 'Completion rate',
      value: `${report.completionRate.toFixed(0)}%`,
      subtitle: 'Completed ÷ total',
      color: 'border-foreground/20 bg-accent text-foreground',
    },
  ];

  return (
    <div>
      <PageHeader
        title="Project Dashboard"
        description={`Reporting for ${project.name}.`}
      />

      <ErrorBanner message={error} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => (
          <Card key={card.title} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{card.title}</p>
                <p className="text-2xl font-semibold text-foreground">{card.value}</p>
                <p className="text-xs text-muted-foreground">{card.subtitle}</p>
              </div>
              <div className={`w-8 h-8 rounded flex items-center justify-center ${card.color}`}>
                <span className="text-[10px]">{card.title.charAt(0)}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-foreground">Tasks by status</h2>
          <div className="space-y-2">
            {['Pending', 'InProgress', 'ForReview', 'Blocked', 'Completed', 'Cancelled'].map((status) => {
              const count = report.tasksByStatus[status as TaskStatus] ?? 0;
              return (
                <div key={status} className="flex items-center justify-between py-1.5 text-sm">
                  <span className="text-muted-foreground">{status}</span>
                  <span className={`font-medium ${statusColors[status as TaskStatus]}`}>{count}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="hidden md:block">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Tasks by priority</h2>
          <div className="space-y-2">
            {['Urgent', 'High', 'Medium', 'Low'].map((priority) => {
              const count = report.tasksByPriority[priority] ?? 0;
              return (
                <div key={priority} className="flex items-center justify-between py-1.5 text-sm">
                  <span className="text-muted-foreground">{priority}</span>
                  <span className="font-medium">{count}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {report.overdue.length > 0 && (
        <Card className="mt-8">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Overdue tasks</h2>
          <ul className="space-y-2">
            {report.overdue.map((task) => (
              <li key={task.id} className="px-4 py-2 rounded-lg border border-destructive/20 bg-destructive/5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{task.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      Due {formatDate(task.dueDate)}
                    </p>
                  </div>
                  <TaskStatusBadge status={task.status} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {report.recentlyCompleted.length > 0 && (
        <Card className="mt-8">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Recently completed</h2>
          <ul className="space-y-2">
            {report.recentlyCompleted.map((task) => (
              <li key={task.id} className="px-4 py-2 rounded-lg border border-primary/20 bg-primary/5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{task.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      Completed {formatDate(task.completedAt)}
                    </p>
                  </div>
                  <TaskStatusBadge status={task.status} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
