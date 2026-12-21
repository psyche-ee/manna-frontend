import type { AuthSession, MessageResponse, PasswordChangeResult } from './types';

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
