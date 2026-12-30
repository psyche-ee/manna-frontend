import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { errorMessage, getMyTasks } from '../api';
import { useAuth } from '../auth';
import { formatDate } from '../format';
import type { TaskItem, TaskPriority, TaskStatus } from '../types';import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Input,
  PageHeader,
  Select,
  Spinner,
  TaskStatusBadge,
  taskStatusLabel,
} from '../components/ui';

const allStatuses: TaskStatus[] = [
  'Pending',
  'InProgress',
  'ForReview',
  'Blocked',
  'Completed',
  'Cancelled',
];

const allPriorities: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

const priorityStyles: Record<TaskPriority, string> = {
  Low: 'border-border bg-muted text-muted-foreground',
  Medium: 'border-foreground/15 bg-secondary text-foreground',
  High: 'border-foreground/20 bg-accent text-foreground',
  Urgent: 'border-destructive bg-destructive text-destructive-foreground',
};

type StatusFilter = TaskStatus | 'All';

export default function MyTasks() {
  const { session } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'All'>('All');
  const [search, setSearch] = useState('');

  const userId = session?.userId;

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    getMyTasks({ includeCompleted: false })
      .then((loadedTasks) => setTasks(loadedTasks))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [userId]);

  const priorityLabel = (p: TaskPriority): string => {
    switch (p) {
      case 'Low': return 'Low';
      case 'Medium': return 'Medium';
      case 'High': return 'High';
      case 'Urgent': return 'Urgent';
      default: return p;
    }
  };

  const filtered = tasks.filter((task) => {
    if (statusFilter !== 'All' && task.status !== statusFilter) return false;
    if (priorityFilter !== 'All' && task.priority !== priorityFilter) return false;
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      return task.title.toLowerCase().includes(term) || (task.description ?? '').toLowerCase().includes(term);
    }
    return true;
  });

  if (loading) return <Spinner label="Loading your tasks..." />;
  if (error) return <ErrorBanner message={error} />;

  return (
    <div>
      <PageHeader
        title="My Tasks"
        description="All tasks assigned to you across your projects."
      />

      <ErrorBanner message={error} />

      <Card className="mb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <Field label="Search" htmlFor="my-task-search">
              <Input
                id="my-task-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tasks..."
                className="sm:w-64"
              />
            </Field>
            <Field label="Status" htmlFor="my-task-status">
              <Select
                id="my-task-status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                className="w-auto min-w-44"
              >
                <option value="All">All statuses</option>
                {allStatuses.map((s) => (
                  <option key={s} value={s}>{taskStatusLabel(s)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="my-task-priority">
              <Select
                id="my-task-priority"
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value as TaskPriority | 'All')}
                className="w-auto min-w-44"
              >
                <option value="All">All priorities</option>
                {allPriorities.map((p) => (
                  <option key={p} value={p}>{priorityLabel(p)}</option>
                ))}
              </Select>
            </Field>
          </div>
          <p className="text-sm text-muted-foreground">
            {filtered.length} task{filtered.length === 1 ? '' : 's'}
          </p>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tasks assigned to you"
          description="Tasks assigned to you will appear here."
          action={
            <Button onClick={() => navigate('/tasks')}>Browse all tasks</Button>
          }
        />
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-border">
            {filtered.map((task) => (
              <li key={task.id} className="px-5 py-4">
                <Link
                  to={`/tasks/${task.id}`}
                  className="block px-5 py-4 transition-colors hover:bg-muted/40"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-foreground">{task.title}</h3>
                      <p className="text-xs text-muted-foreground truncate max-w-xs">
                        {task.description ?? ''}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span className="hidden md:block">Project</span>
                        <span>Due {formatDate(task.dueDate)}</span>
                        {task.priority !== 'Medium' && (
                          <span className={`font-medium ${priorityStyles[task.priority]}`}>
                            {priorityLabel(task.priority)}
                          </span>
                        )}
                      </div>
                    </div>
                    <TaskStatusBadge status={task.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
