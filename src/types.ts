export type ProjectRole = 'Admin' | 'Manager' | 'Member';

export type InvitationStatus = 'Pending' | 'Accepted' | 'Declined' | 'Expired' | 'Revoked';

export type TaskStatus =
  | 'Pending'
  | 'InProgress'
  | 'ForReview'
  | 'Blocked'
  | 'Completed'
  | 'Cancelled';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type RecurrenceFrequency = 'Daily' | 'Weekly' | 'Monthly';

export interface AuthSession {
  token: string;
  userId: string;
  email: string;
  fullName: string;
  hasPassword?: boolean;
}

export interface RegisterResult {
  email: string;
  emailSent: boolean;
  message: string;
}

export interface MessageResponse {
  message: string;
}

export interface PasswordChangeResult {
  message: string;
  emailSent: boolean;
  emailMessage: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  isArchived: boolean;
  currentUserRole: ProjectRole;
  activeMemberCount: number;
  taskCount: number;
}

export interface ProjectMember {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: ProjectRole;
  joinedAt: string;
}

export interface ProjectActivity {
  id: string;
  userId: string | null;
  userName: string | null;
  action: string;
  details: string | null;
  createdAt: string;
}

export interface Invitation {
  id: string;
  projectId: string;
  email: string;
  role: ProjectRole;
  status: InvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
  invitedByName: string;
}

export interface EmailDelivery {
  sent: boolean;
  message: string;
}

export interface InvitationCreated {
  invitation: Invitation;
  emailDelivery: EmailDelivery;
}

export interface InvitationPreview {
  projectId: string;
  projectName: string;
  inviterName: string;
  email: string;
  role: ProjectRole;
  status: InvitationStatus;
  expiresAt: string;
  canAccept: boolean;
}

export interface AcceptedInvitation {
  projectId: string;
  projectName: string;
  role: ProjectRole;
}

export interface TaskAssignment {
  id: string;
  userId: string;
  fullName: string;
  responsibility: string | null;
  status: TaskStatus;
  assignedById: string | null;
  assignedAt: string;
  endedAt: string | null;
}

export interface Subtask {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  estimatedEffort: number | null;
  createdByUserId: string | null;
  createdByName: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignments: TaskAssignment[];
}

export interface TaskLabel {
  id: string;
  projectId: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface TaskChecklistItem {
  id: string;
  taskItemId: string;
  title: string;
  isCompleted: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface TaskDependency {
  id: string;
  taskItemId: string;
  dependsOnTaskId: string;
  dependsOnTaskTitle: string;
  dependsOnTaskStatus: TaskStatus;
  createdAt: string;
}

export interface TaskWatcher {
  id: string;
  taskItemId: string;
  userId: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface TaskAttachment {
  id: string;
  taskItemId: string;
  uploadedByUserId: string;
  uploadedByName: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  filePath: string;
  createdAt: string;
}

export interface TaskTemplate {
  id: string;
  projectId: string;
  createdByUserId: string;
  createdByName: string;
  title: string;
  description: string | null;
  priority: TaskPriority | null;
  estimatedEffort: number | null;
  createdAt: string;
}

export interface RecurringTaskRule {
  id: string;
  taskItemId: string;
  frequency: RecurrenceFrequency;
  interval: number;
  endsAt: string | null;
  maxOccurrences: number | null;
  occurrencesCreated: number;
  isActive: boolean;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  estimatedEffort: number | null;
  dueDate: string | null;
  createdByUserId: string | null;
  createdByName: string | null;
  completedAt: string | null;
  isArchived: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  parentTaskId: string | null;
  parentTaskTitle: string | null;
  assignments: TaskAssignment[];
  labels: TaskLabel[];
  checklistItems: TaskChecklistItem[];
  dependencies: TaskDependency[];
  dependedOnBy: TaskDependency[];
  watchers: TaskWatcher[];
  attachments: TaskAttachment[];
  subtasks: Subtask[];
}

export interface TaskPage {
  items: TaskItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface TaskComment {
  id: string;
  userId: string;
  fullName: string;
  content: string;
  createdAt: string;
}

export interface TaskStatusHistory {
  id: string;
  oldStatus: TaskStatus;
  newStatus: TaskStatus;
  changedByUserId: string | null;
  changedByName: string | null;
  changedAt: string;
}

export interface NotificationItem {
  id: string;
  projectId: string | null;
  projectName: string | null;
  title: string;
  message: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface CreateProjectRequest {
  name: string;
  description: string | null;
}

export interface CreateTaskRequest {
  title: string;
  description: string | null;
  dueDate: string | null;
  priority?: TaskPriority;
  estimatedEffort?: number;
  assigneeIds?: string[];
  labelIds?: string[];
  dependsOnTaskIds?: string[];
  parentTaskId?: string;
}

export interface UpdateTaskRequest {
  title: string;
  description: string | null;
  dueDate: string | null;
  priority?: TaskPriority;
  estimatedEffort?: number;
}

export interface CreateInvitationRequest {
  email: string;
  role: ProjectRole;
}

export interface CreateTaskLabelRequest {
  name: string;
  color: string;
}

export interface UpdateTaskLabelRequest {
  name: string;
  color: string;
}

export interface CreateTaskChecklistItemRequest {
  title: string;
}

export interface UpdateTaskChecklistItemRequest {
  title?: string;
  isCompleted?: boolean;
  sortOrder?: number;
}

export interface CreateTaskDependencyRequest {
  dependsOnTaskId: string;
}

export interface AddTaskWatcherRequest {
  userId: string;
}

export interface UploadTaskAttachmentRequest {
  fileName: string;
  contentType: string;
  filePath: string;
  fileSizeBytes: number;
}

export interface CreateTaskTemplateRequest {
  title: string;
  description: string | null;
  priority?: TaskPriority;
  estimatedEffort?: number;
}

export interface UpdateTaskTemplateRequest {
  title: string;
  description: string | null;
  priority?: TaskPriority;
  estimatedEffort?: number;
}

export interface InstantiateTaskTemplateRequest {
  templateId: string;
  titleOverride?: string;
  dueDate?: string | null;
  assigneeIds?: string[];
}

export interface CreateRecurringTaskRuleRequest {
  frequency: RecurrenceFrequency;
  interval: number;
  endsAt?: string | null;
  maxOccurrences?: number | null;
}

export interface UpdateRecurringTaskRuleRequest {
  frequency?: RecurrenceFrequency;
  interval?: number;
  endsAt?: string | null;
  maxOccurrences?: number | null;
  isActive?: boolean;
}

export interface ProjectTaskReport {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  blockedTasks: number;
  completionRate: number;
  tasksByStatus: Record<TaskStatus, number>;
  tasksByPriority: Record<TaskPriority, number>;
  recentlyCompleted: TaskItem[];
  overdue: TaskItem[];
}
