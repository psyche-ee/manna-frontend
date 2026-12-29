import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { apiFetch } from '../api';
import { useAuth } from '../auth';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

export function NotificationBell({
  compact = false,
  onNavigate,
}: {
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const { session } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!session) return;

    let cancelled = false;

    const load = async () => {
      try {
        const data = await apiFetch<{ count: number }>('/api/notifications/unread-count');
        if (!cancelled) setUnread(data.count);
      } catch {
        if (!cancelled) setUnread(0);
      }
    };

    void load();
    const handleChange = () => void load();
    window.addEventListener('manna:notifications-changed', handleChange);

    return () => {
      cancelled = true;
      window.removeEventListener('manna:notifications-changed', handleChange);
    };
  }, [session]);

  return (
    <NavLink
      to="/notifications"
      onClick={onNavigate}
      aria-label={compact ? `Notifications${unread > 0 ? ` (${unread} unread)` : ''}` : undefined}
      className={({ isActive }) => cn(
        'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
        compact && 'justify-center px-2.5',
        isActive
          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      <Bell className="size-4 shrink-0" />
      {!compact && <span className="flex-1">Notifications</span>}
      {unread > 0 && (
        <Badge className="h-5 min-w-5 justify-center bg-primary px-1.5 text-[11px] font-bold text-primary-foreground hover:bg-primary/90">
          {unread > 99 ? '99+' : unread}
        </Badge>
      )}
    </NavLink>
  );
}
