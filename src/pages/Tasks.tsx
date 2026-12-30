import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, errorMessage, getLabels } from '../api';
import { useProjects } from '../projects';
import { formatDate } from '../format';
import type { TaskItem, TaskPage, TaskPriority, TaskStatus } from '../types';
import {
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

type StatusFilter = TaskStatus | 'All';
type SortOption = 'newest' | 'due' | 'title' | 'priority';

const PAGE_SIZE = 8;

export default function Tasks() {
  const { activeProject } = useProjects();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [labels, setLabels] = useState<{ id: string; name: string; color: string }[]>([]);
  const [labelsLoading, setLabelsLoading] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'All'>('All');
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [onlyMine, setOnlyMine] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);

  const project = activeProject;
  const projectId = project?.id;
  const canManage = project?.currentUserRole === 'Admin' || project?.currentUserRole === 'Manager';

  useEffect(() => {
    setStatusFilter('All');
    setPriorityFilter('All');
    setSelectedLabelIds([]);
    setSearch('');
    setDebouncedSearch('');
    setSortBy('newest');
    setOnlyMine(false);
    setIncludeArchived(false);
    setPage(1);
  }, [projectId]);

  useEffect(() => {
    if (!projectId) return;
    setLabelsLoading(true);
    getLabels(projectId)
      .then((loadedLabels) => {
        setLabels(loadedLabels.map((l) => ({ id: l.id, name: l.name, color: l.color })));
      })
      .catch(() => {
        setLabels([]);
      })
      .finally(() => setLabelsLoading(false));
  }, [projectId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  const loadTasks = useCallback(async (signal: AbortSignal) => {
    if (!projectId) return;

    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
      sort: sortBy,
    });

    if (statusFilter !== 'All') params.set('status', statusFilter);
    if (priorityFilter !== 'All') params.set('priority', priorityFilter);
    if (selectedLabelIds.length > 0) params.set('labelIds', selectedLabelIds.join(','));
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (onlyMine) params.set('onlyMine', 'true');
    if (includeArchived) params.set('includeArchived', 'true');

    setLoading(true);
    setError('');

    try {
      const data = await apiFetch<TaskPage>(
        `/api/projects/${projectId}/tasks?${params.toString()}`,
        { signal },
      );

      setTasks(data.items);
      setTotalCount(data.totalCount);
      setTotalPages(Math.max(1, data.totalPages));

      if (data.page !== page) setPage(data.page);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(errorMessage(err));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [projectId, page, statusFilter, priorityFilter, selectedLabelIds, sortBy, onlyMine, includeArchived, debouncedSearch]);

  useEffect(() => {
    const controller = new AbortController();
    void loadTasks(controller.signal);

    return () => controller.abort();
  }, [loadTasks]);

  const hasActiveFilters =
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    selectedLabelIds.length > 0 ||
    onlyMine ||
    includeArchived ||
    search.trim().length > 0;

  const updateFilter = (next: () => void) => {
    next();
    setPage(1);
  };

  const clearFilters = () => {
    updateFilter(() => {
      setSearch('');
      setStatusFilter('All');
      setPriorityFilter('All');
      setSelectedLabelIds([]);
      setOnlyMine(false);
      setIncludeArchived(false);
    });
  };

  const priorityLabel = (p: TaskPriority): string => {
    switch (p) {
      case 'Low': return 'Low';
      case 'Medium': return 'Medium';
      case 'High': return 'High';
      case 'Urgent': return 'Urgent';
      default: return p;
    }
  };

  if (!project) return null;

  return (
    <div>
      <PageHeader
        title="Tasks"
        description={`Tasks in ${project.name}. Every task belongs to this project and can only be assigned to active members.`}
        actions={canManage
          ? <Button onClick={() => navigate('/tasks/new')}>New task</Button>
          : undefined}
      />

      <Card className="mb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <Field label="Search" htmlFor="task-search">
              <Input
                id="task-search"
                value={search}
                onChange={(event) => updateFilter(() => setSearch(event.target.value))}
                placeholder="Search tasks..."
                aria-label="Search tasks by title, description, or assignee"
                className="sm:w-64"
              />
            </Field>
            <Field label="Status" htmlFor="task-status-filter">
              <Select
                id="task-status-filter"
                value={statusFilter}
                onChange={(event) => updateFilter(() => setStatusFilter(event.target.value as StatusFilter))}
                className="w-auto min-w-44"
              >
                <option value="All">All statuses</option>
                {allStatuses.map((status) => (
                  <option key={status} value={status}>{taskStatusLabel(status)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="task-priority-filter">
              <Select
                id="task-priority-filter"
                value={priorityFilter}
                onChange={(event) => updateFilter(() => setPriorityFilter(event.target.value as TaskPriority | 'All'))}
                className="w-auto min-w-44"
              >
                <option value="All">All priorities</option>
                {allPriorities.map((p) => (
                  <option key={p} value={p}>{priorityLabel(p)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Labels" htmlFor="task-label-filter">
              <Select
                id="task-label-filter"
                multiple
                size={Math.min(labels.length + 1, 5)}
                value={selectedLabelIds}
                onChange={(event) => {
                  const vals = Array.from(event.target.selectedOptions).map((o) => o.value);
                  setSelectedLabelIds(vals);
                }}
                className="w-auto min-w-44"
              >
                <option value="">All labels</option>
                {labels.map((label) => (
                  <option key={label.id} value={label.id} style={{ color: label.color }}>
                    {label.name}
                  </option>
                ))}
              </Select>
              {labelsLoading && <Spinner label="Loading labels..." />}
            </Field>
            <Field label="Sort by" htmlFor="task-sort">
              <Select
                id="task-sort"
                value={sortBy}
                onChange={(event) => updateFilter(() => setSortBy(event.target.value as SortOption))}
                className="w-auto min-w-40"
              >
                <option value="newest">Newest first</option>
                <option value="due">Due date</option>
                <option value="title">Title (A-Z)</option>
                <option value="priority">Priority</option>
              </Select>
            </Field>
            <label className="flex h-9 items-center gap-2 text-sm font-medium text-foreground/80">
              <input
                type="checkbox"
                checked={onlyMine}
                onChange={(event) => updateFilter(() => setOnlyMine(event.target.checked))}
                className="h-4 w-4 rounded border-input text-primary focus:ring-ring/40"
              />
              Only my tasks
            </label>
            {canManage && (
              <label className="flex h-9 items-center gap-2 text-sm font-medium text-foreground/80">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(event) => updateFilter(() => setIncludeArchived(event.target.checked))}
                  className="h-4 w-4 rounded border-input text-primary focus:ring-ring/40"
                />
                Show archived
              </label>
            )}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                className="h-9 px-3"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {hasActiveFilters
              ? `${totalCount} matching task${totalCount === 1 ? '' : 's'}`
              : `${totalCount} task${totalCount === 1 ? '' : 's'}`}
          </p>
        </div>
      </Card>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading tasks..." />
      ) : totalCount === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No tasks match these filters' : 'No tasks yet'}
          description={hasActiveFilters
            ? 'Try a different search, status, priority, label, or clear the filters.'
            : (canManage
              ? 'Create the first task and assign it to a project member.'
              : 'There are no tasks in this project yet.')}
          action={hasActiveFilters
            ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
            : (canManage
              ? <Button onClick={() => navigate('/tasks/new')}>Create task</Button>
              : undefined)}
        />
      ) : (
        <>
          <Card className="p-0">
            <ul className="divide-y divide-border">
              {tasks.map((task) => {
                const activeAssignments = task.assignments.filter((assignment) => assignment.endedAt === null);

                return (
                  <li key={task.id}>
                    <Link
                      to={`/tasks/${task.id}`}
                      className="group block px-5 py-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                            {task.title}
                          </h3>
                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{task.description}</p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="hidden md:block">Created {formatDate(task.createdAt)}</span>
                            <span>Due {formatDate(task.dueDate)}</span>
                            <span>
                              {task.priority !== 'Medium' && (
                                <span className="font-medium">
                                  {priorityLabel(task.priority)}
                                </span>
                              )}
                              {activeAssignments.length === 0
                                ? 'Unassigned'
                                : `Assigned to ${activeAssignments.map((assignment) => assignment.fullName).join(', ')}`}
                            </span>
                            {task.labels.length > 0 && (
                              <span className="hidden md:block flex gap-1">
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
                              </span>
                            )}
                          </div>
                        </div>
                        <TaskStatusBadge status={task.status} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
