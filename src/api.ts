import type {
  AuthSession,
  AddTaskWatcherRequest,
  CreateRecurringTaskRuleRequest,
  CreateTaskChecklistItemRequest,
  CreateTaskDependencyRequest,
  CreateTaskLabelRequest,
  CreateTaskRequest,
  CreateTaskTemplateRequest,
  MessageResponse,
  PasswordChangeResult,
  RecurrenceFrequency,
  TaskAttachment,
  TaskChecklistItem,
  TaskDependency,
  TaskItem,
  TaskLabel,
  TaskPage,
  TaskPriority,
  TaskStatus,
  TaskTemplate,
  TaskWatcher,
  UpdateRecurringTaskRuleRequest,
  UpdateTaskChecklistItemRequest,
  UpdateTaskLabelRequest,
  UpdateTaskRequest,
  UpdateTaskTemplateRequest,
  UploadTaskAttachmentRequest,
} from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'https://manna-backend-33g4.onrender.com';
const SESSION_KEY = 'manna_session';
const ACTIVE_PROJECT_KEY = 'manna_active_project';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getSession(): AuthSession | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (!parsed.token || !parsed.userId || !parsed.email) return null;
    return {
      token: parsed.token,
      userId: parsed.userId,
      email: parsed.email,
      fullName: parsed.fullName ?? parsed.email,
      hasPassword: parsed.hasPassword,
    };
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  return getSession()?.token ?? null;
}

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function googleLoginUrl(returnTo = '/dashboard'): string {
  return apiUrl(`/api/auth/google/login?returnUrl=${encodeURIComponent(returnTo)}`);
}

export interface AuthProviders {
  google: boolean;
}

export async function getAuthProviders(): Promise<AuthProviders> {
  return apiFetch<AuthProviders>('/api/auth/providers');
}

export async function requestPasswordReset(email: string): Promise<MessageResponse> {
  return apiFetch<MessageResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token: string, newPassword: string): Promise<MessageResponse> {
  return apiFetch<MessageResponse>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  });
}

export async function changePassword(
  currentPassword: string | null,
  newPassword: string,
): Promise<PasswordChangeResult> {
  return apiFetch<PasswordChangeResult>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function getSessionFromToken(token: string): Promise<AuthSession> {
  const response = await fetch(apiUrl('/api/auth/me'), {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response));
  }

  const user = (await response.json()) as Omit<AuthSession, 'token'>;
  return { token, ...user };
}

export function setSession(session: AuthSession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function getActiveProjectId(): string | null {
  return localStorage.getItem(ACTIVE_PROJECT_KEY);
}

export function setActiveProjectId(projectId: string) {
  localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
}

export function clearActiveProjectId() {
  localStorage.removeItem(ACTIVE_PROJECT_KEY);
}

function notifyUnauthorized() {
  clearSession();
  window.dispatchEvent(new Event('manna:unauthorized'));
}

async function readErrorMessage(response: Response): Promise<string> {
  const text = await response.text();
  if (!text) return `Request failed with status ${response.status}.`;

  try {
    const payload = JSON.parse(text) as {
      detail?: string;
      title?: string;
      errors?: Record<string, string[]>;
      message?: string;
    };

    if (payload.detail) return payload.detail;
    if (payload.message) return payload.message;

    if (payload.errors) {
      const messages = Object.values(payload.errors).flat();
      if (messages.length > 0) return messages.join(' ');
    }

    return payload.title ?? text;
  } catch {
    return text;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);

  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!response.ok) {
    const message = await readErrorMessage(response);

    if (response.status === 401 && token) {
      notifyUnauthorized();
    }

    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }

  return undefined as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}

// ---------- Tasks (extended) ----------

export interface TaskFilters {
  page?: number;
  pageSize?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  labelIds?: string[];
  search?: string;
  onlyMine?: boolean;
  sort?: 'newest' | 'due' | 'title' | 'priority';
  includeArchived?: boolean;
}

export async function getProjectTasks(
  projectId: string,
  filters: TaskFilters = {}
): Promise<TaskPage> {
  const params = new URLSearchParams({
    page: String(filters.page ?? 1),
    pageSize: String(filters.pageSize ?? 8),
    sort: filters.sort ?? 'newest',
  });

  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.labelIds?.length) params.set('labelIds', filters.labelIds.join(','));
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.onlyMine) params.set('onlyMine', 'true');
  if (filters.includeArchived) params.set('includeArchived', 'true');

  return apiFetch<TaskPage>(`/api/projects/${projectId}/tasks?${params.toString()}`);
}

export async function getMyTasks(
  { page = 1, pageSize = 50, includeCompleted = false }: { page?: number; pageSize?: number; includeCompleted?: boolean } = {}
): Promise<TaskItem[]> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (includeCompleted) params.set('includeCompleted', 'true');
  return apiFetch<TaskItem[]>(`/api/tasks/my?${params.toString()}`);
}

export async function archiveTask(taskId: string): Promise<TaskItem> {
  return apiFetch<TaskItem>(`/api/tasks/${taskId}/archive`, { method: 'POST' });
}

export async function restoreTask(taskId: string): Promise<TaskItem> {
  return apiFetch<TaskItem>(`/api/tasks/${taskId}/restore`, { method: 'POST' });
}

export async function getSubtasks(taskId: string): Promise<TaskItem[]> {
  return apiFetch<TaskItem[]>(`/api/tasks/${taskId}/subtasks`);
}

export async function createSubtask(
  taskId: string,
  request: CreateTaskRequest
): Promise<TaskItem> {
  return apiFetch<TaskItem>(`/api/tasks/${taskId}/subtasks`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function updateSubtask(
  subtaskId: string,
  request: UpdateTaskRequest
): Promise<TaskItem> {
  return apiFetch<TaskItem>(`/api/subtasks/${subtaskId}`, {
    method: 'PUT',
    body: JSON.stringify(request),
  });
}

export async function deleteSubtask(subtaskId: string): Promise<void> {
  return apiFetch<void>(`/api/subtasks/${subtaskId}`, { method: 'DELETE' });
}

export async function getTaskReport(projectId: string): Promise<{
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
}> {
  return apiFetch(`/api/projects/${projectId}/tasks/report`);
}

export async function exportTasksCsv(projectId: string): Promise<string> {
  return apiFetch<string>(`/api/projects/${projectId}/tasks/export`);
}

// ---------- Labels ----------

export async function getLabels(projectId: string): Promise<TaskLabel[]> {
  return apiFetch<TaskLabel[]>(`/api/projects/${projectId}/labels`);
}

export async function createLabel(projectId: string, request: CreateTaskLabelRequest): Promise<TaskLabel> {
  return apiFetch<TaskLabel>(`/api/projects/${projectId}/labels`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function updateLabel(
  projectId: string,
  labelId: string,
  request: UpdateTaskLabelRequest
): Promise<TaskLabel> {
  return apiFetch<TaskLabel>(`/api/projects/${projectId}/labels/${labelId}`, {
    method: 'PUT',
    body: JSON.stringify(request),
  });
}

export async function deleteLabel(projectId: string, labelId: string): Promise<void> {
  return apiFetch<void>(`/api/projects/${projectId}/labels/${labelId}`, { method: 'DELETE' });
}

export async function assignLabelsToTask(
  projectId: string,
  taskId: string,
  labelIds: string[]
): Promise<TaskLabel[]> {
  return apiFetch<TaskLabel[]>(`/api/projects/${projectId}/tasks/${taskId}/labels/assign`, {
    method: 'POST',
    body: JSON.stringify(labelIds),
  });
}

export async function removeLabelFromTask(
  projectId: string,
  taskId: string,
  labelId: string
): Promise<void> {
  return apiFetch<void>(`/api/projects/${projectId}/tasks/${taskId}/labels/${labelId}`, {
    method: 'DELETE',
  });
}

// ---------- Checklist ----------

export async function getChecklistItems(
  projectId: string,
  taskId: string
): Promise<TaskChecklistItem[]> {
  return apiFetch<TaskChecklistItem[]>(`/api/projects/${projectId}/tasks/${taskId}/checklist`);
}

export async function createChecklistItem(
  projectId: string,
  taskId: string,
  request: CreateTaskChecklistItemRequest
): Promise<TaskChecklistItem> {
  return apiFetch<TaskChecklistItem>(
    `/api/projects/${projectId}/tasks/${taskId}/checklist`,
    { method: 'POST', body: JSON.stringify(request) }
  );
}

export async function updateChecklistItem(
  projectId: string,
  taskId: string,
  checklistItemId: string,
  request: UpdateTaskChecklistItemRequest
): Promise<TaskChecklistItem> {
  return apiFetch<TaskChecklistItem>(
    `/api/projects/${projectId}/tasks/${taskId}/checklist/${checklistItemId}`,
    { method: 'PUT', body: JSON.stringify(request) }
  );
}

export async function deleteChecklistItem(
  projectId: string,
  taskId: string,
  checklistItemId: string
): Promise<void> {
  return apiFetch<void>(
    `/api/projects/${projectId}/tasks/${taskId}/checklist/${checklistItemId}`,
    { method: 'DELETE' }
  );
}

// ---------- Dependencies ----------

export async function getDependencies(
  projectId: string,
  taskId: string
): Promise<TaskDependency[]> {
  return apiFetch<TaskDependency[]>(`/api/projects/${projectId}/tasks/${taskId}/dependencies`);
}

export async function createDependency(
  projectId: string,
  taskId: string,
  request: CreateTaskDependencyRequest
): Promise<TaskDependency> {
  return apiFetch<TaskDependency>(
    `/api/projects/${projectId}/tasks/${taskId}/dependencies`,
    { method: 'POST', body: JSON.stringify(request) }
  );
}

export async function deleteDependency(
  projectId: string,
  taskId: string,
  dependencyId: string
): Promise<void> {
  return apiFetch<void>(
    `/api/projects/${projectId}/tasks/${taskId}/dependencies/${dependencyId}`,
    { method: 'DELETE' }
  );
}

// ---------- Watchers ----------

export async function getWatchers(projectId: string, taskId: string): Promise<TaskWatcher[]> {
  return apiFetch<TaskWatcher[]>(`/api/projects/${projectId}/tasks/${taskId}/watchers`);
}

export async function addWatcher(
  projectId: string,
  taskId: string,
  request: AddTaskWatcherRequest
): Promise<TaskWatcher> {
  return apiFetch<TaskWatcher>(`/api/projects/${projectId}/tasks/${taskId}/watchers`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function removeWatcher(
  projectId: string,
  taskId: string,
  watcherId: string
): Promise<void> {
  return apiFetch<void>(
    `/api/projects/${projectId}/tasks/${taskId}/watchers/${watcherId}`,
    { method: 'DELETE' }
  );
}

// ---------- Attachments ----------

export async function getAttachments(projectId: string, taskId: string): Promise<TaskAttachment[]> {
  return apiFetch<TaskAttachment[]>(`/api/projects/${projectId}/tasks/${taskId}/attachments`);
}

export async function addAttachment(
  projectId: string,
  taskId: string,
  request: UploadTaskAttachmentRequest
): Promise<TaskAttachment> {
  return apiFetch<TaskAttachment>(`/api/projects/${projectId}/tasks/${taskId}/attachments`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function deleteAttachment(
  projectId: string,
  taskId: string,
  attachmentId: string
): Promise<void> {
  return apiFetch<void>(
    `/api/projects/${projectId}/tasks/${taskId}/attachments/${attachmentId}`,
    { method: 'DELETE' }
  );
}

// ---------- Templates ----------

export async function getTemplates(projectId: string): Promise<TaskTemplate[]> {
  return apiFetch<TaskTemplate[]>(`/api/projects/${projectId}/templates`);
}

export async function createTemplate(
  projectId: string,
  request: CreateTaskTemplateRequest
): Promise<TaskTemplate> {
  return apiFetch<TaskTemplate>(`/api/projects/${projectId}/templates`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function updateTemplate(
  projectId: string,
  templateId: string,
  request: UpdateTaskTemplateRequest
): Promise<TaskTemplate> {
  return apiFetch<TaskTemplate>(`/api/projects/${projectId}/templates/${templateId}`, {
    method: 'PUT',
    body: JSON.stringify(request),
  });
}

export async function deleteTemplate(projectId: string, templateId: string): Promise<void> {
  return apiFetch<void>(`/api/projects/${projectId}/templates/${templateId}`, { method: 'DELETE' });
}

export async function instantiateTemplate(
  projectId: string,
  templateId: string,
  request: { titleOverride?: string; dueDate?: string | null; assigneeIds?: string[] }
): Promise<TaskItem> {
  return apiFetch<TaskItem>(`/api/projects/${projectId}/templates/${templateId}/instantiate`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

// ---------- Recurring tasks ----------

export async function getRecurringRules(projectId: string): Promise<{
  id: string;
  taskItemId: string;
  frequency: RecurrenceFrequency;
  interval: number;
  endsAt: string | null;
  maxOccurrences: number | null;
  occurrencesCreated: number;
  isActive: boolean;
  createdAt: string;
}[]> {
  return apiFetch(`/api/projects/${projectId}/recurring-tasks`);
}

export async function createRecurringRule(
  projectId: string,
  taskId: string,
  request: CreateRecurringTaskRuleRequest
): Promise<{
  id: string;
  taskItemId: string;
  frequency: RecurrenceFrequency;
  interval: number;
  endsAt: string | null;
  maxOccurrences: number | null;
  occurrencesCreated: number;
  isActive: boolean;
  createdAt: string;
}> {
  return apiFetch(`/api/projects/${projectId}/recurring-tasks/tasks/${taskId}`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function updateRecurringRule(
  projectId: string,
  ruleId: string,
  request: UpdateRecurringTaskRuleRequest
): Promise<{
  id: string;
  taskItemId: string;
  frequency: RecurrenceFrequency;
  interval: number;
  endsAt: string | null;
  maxOccurrences: number | null;
  occurrencesCreated: number;
  isActive: boolean;
  createdAt: string;
}> {
  return apiFetch(`/api/projects/${projectId}/recurring-tasks/${ruleId}`, {
    method: 'PUT',
    body: JSON.stringify(request),
  });
}

export async function deleteRecurringRule(projectId: string, ruleId: string): Promise<void> {
  return apiFetch<void>(`/api/projects/${projectId}/recurring-tasks/${ruleId}`, {
    method: 'DELETE',
  });
}

