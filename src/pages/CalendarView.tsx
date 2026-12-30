import { useEffect, useMemo, useState } from 'react';
import { useProjects } from '../projects';
import { apiFetch, errorMessage } from '../api';
import { formatDate } from '../format';
import type { TaskItem } from '../types';
import {
  Button,
  ErrorBanner,
  PageHeader,
  Select,
  Spinner,
  TaskStatusBadge,
} from '../components/ui';

export default function CalendarView() {
  const { activeProject } = useProjects();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<'month' | 'week'>('month');
  const [date, setDate] = useState(new Date());

  const project = activeProject;
  const projectId = project?.id;

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    apiFetch<{ items: TaskItem[] }>(`/api/projects/${projectId}/tasks?pageSize=200&includeArchived=false`)
      .then((data) => setTasks(data.items))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [projectId]);

  const startOfMonth = useMemo(() => {
    const d = new Date(date.getFullYear(), date.getMonth(), 1);
    return d;
  }, [date]);

  const daysInMonth = useMemo(() => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }, [date]);

  const firstDayOfWeek = useMemo(() => {
    return startOfMonth.getDay();
  }, [startOfMonth]);

  const tasksByDate = useMemo(() => {
    const map: Record<string, TaskItem[]> = {};
    for (const task of tasks) {
      if (task.dueDate) {
        const d = task.dueDate.split('T')[0];
        if (!map[d]) map[d] = [];
        map[d].push(task);
      }
    }
    return map;
  }, [tasks]);

  const tasksWithDue = useMemo(() => {
    return [...tasks]
      .filter((task) => task.dueDate)
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  }, [tasks]);

  if (!project) return null;
  if (loading) return <Spinner label="Loading calendar..." />;
  if (error) return <ErrorBanner message={error} />;

  const monthYear = date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const prevMonth = () => setDate(new Date(date.getFullYear(), date.getMonth() - 1, 1));
  const nextMonth = () => setDate(new Date(date.getFullYear(), date.getMonth() + 1, 1));

  return (
    <div>
      <PageHeader
        title="Calendar"
        description={`View tasks by due date. Project: ${project.name}`}
      />

      <ErrorBanner message={error} />

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <Button variant="secondary" onClick={prevMonth}>Previous</Button>
        <span className="text-lg font-semibold">{monthYear}</span>
        <Button variant="secondary" onClick={nextMonth}>Next</Button>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-muted-foreground">View:</span>
          <Select
            value={view}
            onChange={(e) => setView(e.target.value as 'month' | 'week')}
            className="w-auto min-w-[100px]"
          >
            <option value="month">Month</option>
            <option value="week">Week</option>
          </Select>
        </div>
      </div>

        {/* Mobile: upcoming due tasks list (necessary info only) */}
        <div className="md:hidden space-y-2">
          {tasksWithDue.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground rounded-lg border border-border">
              No tasks with due dates.
            </p>
          ) : (
            <div className="space-y-2">
              {tasksWithDue.map((task) => (
                <div
                  key={task.id}
                  className="rounded-lg border border-border p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{task.title}</p>
                    <p className="text-xs text-muted-foreground">Due {formatDate(task.dueDate)}</p>
                  </div>
                  <TaskStatusBadge status={task.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Desktop: month grid */}
        <div className="hidden md:block grid grid-cols-7 gap-1">
          {/* Weekday headers */}
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="col-span-1 text-center py-2 text-sm font-semibold text-muted-foreground border-b border-border">
              {day}
            </div>
          ))}
          {/* Empty days before month starts */}
          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="col-span-1 h-24 border border-border/50" />
          ))}
          {/* Days of month */}
          {Array.from({ length: daysInMonth }).map((_, dayIndex) => {
            const day = dayIndex + 1;
            const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayTasks = tasksByDate[dateStr] ?? [];
            const isToday = dateStr === new Date().toISOString().split('T')[0];

            return (
              <div
                key={day}
                className={`col-span-1 min-h-[100px] border border-border/50 p-2 rounded-lg ${isToday ? 'ring-2 ring-primary bg-primary/5' : ''} hover:bg-muted/30`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-sm font-medium ${isToday ? 'text-primary' : 'text-foreground'}`}>{day}</span>
                  {dayTasks.length > 0 && (
                    <span className="text-[10px] font-medium text-primary">{dayTasks.length}</span>
                  )}
                </div>
                <div className="space-y-1">
                  {dayTasks.slice(0, 3).map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-1 px-1 py-0.5 rounded text-[10px] border border-transparent hover:bg-muted/40 cursor-pointer"
                      onClick={() => {}}
                    >
                      <span className="truncate text-foreground/90">{task.title}</span>
                      <TaskStatusBadge status={task.status} />
                    </div>
                  ))}
                  {dayTasks.length > 3 && (
                    <div className="px-1 py-0.5 rounded text-[10px] text-muted-foreground/70">
                      +{dayTasks.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

      <div className="mt-4 flex justify-between text-sm text-muted-foreground">
        <span>
          {tasks.length} task{tasks.length === 1 ? '' : 's'} in project
        </span>
        <span>
          {tasks.filter((t) => t.dueDate).length} with due dates
        </span>
      </div>
    </div>
  );
}
