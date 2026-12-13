export type ProjectRole = 'Admin' | 'Manager' | 'Member';

export type InvitationStatus = 'Pending' | 'Accepted' | 'Declined' | 'Expired' | 'Revoked';

export type TaskStatus =
  | 'Pending'
  | 'InProgress'
  | 'ForReview'
  | 'Blocked'
  | 'Completed'
  | 'Cancelled';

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

export interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate: string | null;
  createdByUserId: string | null;
  createdByName: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignments: TaskAssignment[];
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
  assigneeIds?: string[];
}

export interface CreateInvitationRequest {
  email: string;
  role: ProjectRole;
}
