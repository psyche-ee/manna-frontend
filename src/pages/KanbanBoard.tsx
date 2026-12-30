import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjects } from '../projects';
import { apiFetch, errorMessage } from '../api';
import { formatDate } from '../format';
import type { TaskItem, TaskPriority, TaskStatus } from '../types';
import {
  Button,
  Card,
  ErrorBanner,
  PageHeader,
  Spinner,
} from '../components/ui';

const columnStatuses: TaskStatus[] = [
  'Pending',
  'InProgress',
  'ForReview',
  'Blocked',
  'Completed',
];

const columnTitles: Record<TaskStatus, string> = {
  Pending: 'To Do',
  InProgress: 'In Progress',
  ForReview: 'For Review',
  Blocked: 'Blocked',
  Completed: 'Done',
  Cancelled: 'Cancelled',
};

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

export default function KanbanBoard() {
  const { activeProject } = useProjects();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const project = activeProject;
  const projectId = project?.id;
  const canManage = project?.currentUserRole === 'Admin' || project?.currentUserRole === 'Manager';

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);

    Promise.all([
      apiFetch<{ items: TaskItem[] }>(`/api/projects/${projectId}/tasks?includeArchived=false&pageSize=200`),
    ])
      .then(([loadedTasks]) => {
        setTasks(loadedTasks.items);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [projectId]);

  const tasksByStatus = useMemo(() => {
    const map: Record<TaskStatus, TaskItem[]> = {
      Pending: [],
      InProgress: [],
      ForReview: [],
      Blocked: [],
      Completed: [],
      Cancelled: [],
    };
    for (const task of tasks) {
      if (map[task.status]) map[task.status].push(task);
    }
    return map;
  }, [tasks]);

  if (!project) return null;
  if (loading) return <Spinner label="Loading board..." />;
  if (error) return <ErrorBanner message={error} />;

  return (
    <div>
      <PageHeader
        title="Kanban Board"
        description={`Drag tasks between columns to update their status. Project: ${project.name}`}
        actions={canManage && (
          <Button onClick={() => navigate('/tasks/new')}>New task</Button>
        )}
      />

      <ErrorBanner message={error} />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-4 min-h-[500px] sm:min-h-[600px] overflow-x-auto pb-2">
          {columnStatuses.map((status) => (
            <Card
              key={status}
              className="flex flex-col w-[300px] shrink-0 bg-secondary/30"
            >
              <div className="p-4 flex items-center justify-between border-b border-border">
                <h3 className="font-semibold text-foreground">
                  {columnTitles[status]}
                </h3>
                <span className="text-xs font-medium text-muted-foreground">
                  {tasksByStatus[status].length}
                </span>
              </div>
              <div className="flex-1 p-2 min-h-[400px]">
                {tasksByStatus[status].length === 0 ? (
                  <div className="h-8 flex items-center justify-center">
                    <span className="text-xs text-muted-foreground">—</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {tasksByStatus[status].map((task) => (
                      <div
                        key={task.id}
                        className="rounded-lg border border-border p-3 bg-card cursor-pointer transition-colors hover:bg-muted/50"
                        onClick={() => navigate(`/tasks/${task.id}`)}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="text-sm font-semibold text-foreground truncate">
                            {task.title}
                          </h4>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${priorityStyles[task.priority]}`}>
                            {priorityLabels[task.priority]}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          {task.assignments.filter((a) => a.endedAt === null).length > 0 ? (
                            <span title={task.assignments.filter((a) => a.endedAt === null).map((a) => a.fullName).join(', ')}>
                              {task.assignments.filter((a) => a.endedAt === null)[0].fullName}
                              {task.assignments.filter((a) => a.endedAt === null).length > 1 && `+${task.assignments.filter((a) => a.endedAt === null).length - 1}`}
                            </span>
                          ) : (
                            <span className="italic">Unassigned</span>
                          )}
                          {task.dueDate && <span>• {formatDate(task.dueDate)}</span>}
                        </div>
                        {task.labels.length > 0 && (
                          <div className="mt-1 flex gap-1">
                            {task.labels.map((label) => (
                              <span
                                key={label.id}
                                className="text-[10px] font-medium px-1.5 py-0.5 rounded border"
                                style={{
                                  borderColor: label.color,
                                  color: label.color,
                                  backgroundColor: `${label.color}20`,
                                }}
                              >
                                {label.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {tasks.length} task{tasks.length === 1 ? '' : 's'} across
            {columnStatuses.length} columns
          </span>
        </div>
      </div>
    </div>
  );
}
