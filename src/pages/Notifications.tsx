import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, errorMessage } from '../api';
import { useProjects } from '../projects';
import { formatDateTime } from '../format';
import type { NotificationItem } from '../types';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
} from '../components/ui';

function notifyChanged() {
  window.dispatchEvent(new Event('manna:notifications-changed'));
}

export default function Notifications() {
  const { projects, selectProject } = useProjects();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await apiFetch<NotificationItem[]>('/api/notifications');
      setNotifications(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.isRead).length,
    [notifications],
  );

  const setReadState = async (notification: NotificationItem, isRead: boolean) => {
    setBusyId(notification.id);
    setActionError('');

    try {
      await apiFetch<void>(`/api/notifications/${notification.id}/read`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead }),
      });
      setNotifications((current) => current.map((item) => (
        item.id === notification.id ? { ...item, isRead } : item
      )));
      notifyChanged();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((notification) => !notification.isRead);
    if (unread.length === 0) return;

    setMarkingAll(true);
    setActionError('');

    try {
      await Promise.all(unread.map((notification) => apiFetch<void>(
        `/api/notifications/${notification.id}/read`,
        { method: 'PATCH', body: JSON.stringify({ isRead: true }) },
      )));
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      notifyChanged();
    } catch (err) {
      setActionError(errorMessage(err));
      await loadNotifications();
    } finally {
      setMarkingAll(false);
    }
  };

  const openProject = (notification: NotificationItem) => {
    if (!notification.projectId) return;

    const project = projects.find((item) => item.id === notification.projectId);
    if (!project) {
      setActionError('You no longer have access to this project.');
      return;
    }

    if (!notification.isRead) {
      void setReadState(notification, true);
    }

    selectProject(project.id);
    navigate('/dashboard');
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        description="Updates about your projects, roles, and invitations."
        actions={unreadCount > 0
          ? (
            <Button variant="secondary" onClick={() => void handleMarkAllRead()} disabled={markingAll}>
              {markingAll ? 'Marking...' : 'Mark all as read'}
            </Button>
          )
          : undefined}
      />

      <ErrorBanner message={error} />
      <ErrorBanner message={actionError} />

      {loading ? (
        <Spinner label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="When your role changes or you join a project, updates will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <Card
              key={notification.id}
              className={notification.isRead ? '' : 'border-primary/30 bg-primary/5 dark:bg-primary/10'}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground">{notification.title}</h2>
                    {!notification.isRead && (
                      <span className="rounded-full bg-golden/20 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
                        Unread
                      </span>
                    )}
                  </div>
                  {notification.message && (
                    <p className="mt-1 text-sm text-foreground/80">{notification.message}</p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {notification.projectName ?? 'General'}
                    {' · '}
                    {formatDateTime(notification.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {notification.projectId && (
                    <Button
                      variant="secondary"
                      onClick={() => openProject(notification)}
                      disabled={busyId === notification.id}
                      className="px-3 py-1.5 text-xs"
                    >
                      Open project
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    onClick={() => void setReadState(notification, !notification.isRead)}
                    disabled={busyId === notification.id}
                    className="px-3 py-1.5 text-xs"
                  >
                    {busyId === notification.id
                      ? 'Saving...'
                      : notification.isRead ? 'Mark unread' : 'Mark read'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
