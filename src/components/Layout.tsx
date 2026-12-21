import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Check,
  ChevronsUpDown,
  KeyRound,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Users,
} from 'lucide-react';
import { useAuth } from '../auth';
import { useProjects } from '../projects';
import { cn } from '../lib/utils';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from './ThemeToggle';
import { RoleBadge } from './ui';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from './ui/sheet';

type SidebarMode = 'full' | 'icons';

const SIDEBAR_MODE_KEY = 'manna-sidebar-mode';

function readSidebarMode(): SidebarMode {
  try {
    return localStorage.getItem(SIDEBAR_MODE_KEY) === 'icons' ? 'icons' : 'full';
  } catch {
    return 'full';
  }
}

function initials(name: string | undefined): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function navItemClass({
  isActive,
  collapsed = false,
}: {
  isActive: boolean;
  collapsed?: boolean;
}): string {
  return cn(
    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
    collapsed && 'justify-center gap-0 px-0',
    isActive
      ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm shadow-primary/5'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  );
}

function SidebarToggle({ mode, onCycle }: { mode: SidebarMode; onCycle: () => void }) {
  const config = {
    full: { icon: PanelLeftClose, label: 'Collapse to icons only' },
    icons: { icon: PanelLeftOpen, label: 'Expand sidebar' },
  }[mode];
  const Icon = config.icon;

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={onCycle}
      title={config.label}
      aria-label={config.label}
    >
      <Icon />
    </Button>
  );
}

function SidebarContent({
  onNavigate,
  collapsed = false,
  onToggleSidebar,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleSidebar?: () => void;
}) {
  const { session, signOut } = useAuth();
  const { projects, activeProject, selectProject } = useProjects();
  const navigate = useNavigate();

  const role = activeProject?.currentUserRole;
  const isAdmin = role === 'Admin';
  const canManage = role === 'Admin' || role === 'Manager';
  const projectName = activeProject?.name ?? 'Select a project';

  const handleSignOut = () => {
    signOut();
    onNavigate?.();
    navigate('/login', { replace: true });
  };

  const goTo = (path: string) => {
    navigate(path);
    onNavigate?.();
  };

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div
        className={cn(
          'flex',
          collapsed
            ? 'flex-col items-center gap-2 px-2 pb-2 pt-3'
            : 'items-center justify-between px-5 pb-2 pt-3',
        )}
      >
        <Link to="/dashboard" onClick={onNavigate} className="inline-flex items-center" title="ManNa">
          <img src="/logo.png" alt="ManNa" className={collapsed ? 'h-9 w-auto' : 'h-12 w-auto'} />
        </Link>
        <div className={cn('flex items-center gap-1', collapsed && 'flex-col')}>
          {onToggleSidebar && (
            <SidebarToggle
              mode={collapsed ? 'icons' : 'full'}
              onCycle={onToggleSidebar}
            />
          )}
          <ThemeToggle />
        </div>
      </div>

      <div className="px-3">
        {projects.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                'flex w-full items-center gap-3 rounded-xl border border-sidebar-border bg-sidebar px-3 py-2.5 text-left transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                collapsed && 'justify-center gap-0 px-0',
              )}
              title={projectName}
              aria-label={collapsed ? `Active project: ${projectName}` : undefined}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                {activeProject?.name.slice(0, 2).toUpperCase() ?? 'P'}
              </span>
              <span className={cn('min-w-0 flex-1', collapsed && 'hidden')}>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Active project
                </span>
                <span className="block truncate text-sm font-semibold text-foreground">
                  {projectName}
                </span>
              </span>
              <ChevronsUpDown
                className={cn('size-4 shrink-0 text-muted-foreground', collapsed && 'hidden')}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Switch project</DropdownMenuLabel>
                {projects.map((project) => (
                  <DropdownMenuItem
                    key={project.id}
                    onClick={() => {
                      selectProject(project.id);
                      goTo('/dashboard');
                    }}
                    className="py-2"
                  >
                    <span className="grid size-7 place-items-center rounded-md bg-muted text-[10px] font-bold text-muted-foreground">
                      {project.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{project.name}</span>
                    {project.id === activeProject?.id && <Check className="size-4 text-primary" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => goTo('/projects/new')} className="py-2">
                <Plus className="size-4" />
                New project
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button
            className="w-full"
            onClick={() => goTo('/projects/new')}
            title="Create a project"
            aria-label={collapsed ? 'Create a project' : undefined}
          >
            <Plus className="size-4" />
            {!collapsed && <span>Create a project</span>}
          </Button>
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
        {activeProject && (
          <>
            {collapsed ? (
              <div className="mx-1 mb-3 border-t border-sidebar-border" />
            ) : (
              <div className="mb-2 flex items-center justify-between px-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Workspace
                </p>
                {role && <RoleBadge role={role} />}
              </div>
            )}
            <div className="space-y-1">
              <NavLink
                to="/dashboard"
                className={({ isActive }) => navItemClass({ isActive, collapsed })}
                onClick={onNavigate}
                title={collapsed ? 'Overview' : undefined}
                aria-label={collapsed ? 'Overview' : undefined}
              >
                <LayoutDashboard className="size-4 shrink-0" />
                {!collapsed && <span>Overview</span>}
              </NavLink>
              <NavLink
                to="/tasks"
                className={({ isActive }) => navItemClass({ isActive, collapsed })}
                onClick={onNavigate}
                title={collapsed ? 'Tasks' : undefined}
                aria-label={collapsed ? 'Tasks' : undefined}
              >
                <ListTodo className="size-4 shrink-0" />
                {!collapsed && <span>Tasks</span>}
              </NavLink>
              <NavLink
                to="/members"
                className={({ isActive }) => navItemClass({ isActive, collapsed })}
                onClick={onNavigate}
                title={collapsed ? 'Members' : undefined}
                aria-label={collapsed ? 'Members' : undefined}
              >
                <Users className="size-4 shrink-0" />
                {!collapsed && <span>Members</span>}
              </NavLink>
              {canManage && (
                <NavLink
                  to="/activity"
                  className={({ isActive }) => navItemClass({ isActive, collapsed })}
                  onClick={onNavigate}
                  title={collapsed ? 'Activity' : undefined}
                  aria-label={collapsed ? 'Activity' : undefined}
                >
                  <Activity className="size-4 shrink-0" />
                  {!collapsed && <span>Activity</span>}
                </NavLink>
              )}
            </div>

            {isAdmin && (
              <>
                {collapsed ? (
                  <div className="mx-1 mb-3 mt-5 border-t border-sidebar-border" />
                ) : (
                  <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Administration
                  </p>
                )}
                <div className="space-y-1">
                  <NavLink
                    to="/invitations"
                    className={({ isActive }) => navItemClass({ isActive, collapsed })}
                    onClick={onNavigate}
                    title={collapsed ? 'Invitations' : undefined}
                    aria-label={collapsed ? 'Invitations' : undefined}
                  >
                    <Mail className="size-4 shrink-0" />
                    {!collapsed && <span>Invitations</span>}
                  </NavLink>
                  <NavLink
                    to="/settings"
                    className={({ isActive }) => navItemClass({ isActive, collapsed })}
                    onClick={onNavigate}
                    title={collapsed ? 'Settings' : undefined}
                    aria-label={collapsed ? 'Settings' : undefined}
                  >
                    <Settings className="size-4 shrink-0" />
                    {!collapsed && <span>Settings</span>}
                  </NavLink>
                </div>
              </>
            )}
          </>
        )}

        {collapsed ? (
          <div className="mx-1 mb-3 mt-5 border-t border-sidebar-border" />
        ) : (
          <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Account
          </p>
        )}
        <div className="space-y-1">
          <NotificationBell compact={collapsed} onNavigate={onNavigate} />
          <NavLink
            to="/account/password"
            className={({ isActive }) => navItemClass({ isActive, collapsed })}
            onClick={onNavigate}
            title={collapsed ? 'Password' : undefined}
            aria-label={collapsed ? 'Password' : undefined}
          >
            <KeyRound className="size-4 shrink-0" />
            {!collapsed && <span>Password</span>}
          </NavLink>
          {!activeProject && !collapsed && (
            <p className="rounded-xl bg-muted/60 px-3 py-3 text-xs leading-5 text-muted-foreground">
              Create a project or open an invitation to start collaborating.
            </p>
          )}
        </div>
      </nav>

      <div className={cn('border-t border-sidebar-border p-3', collapsed && 'px-2')}>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              'flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
              collapsed && 'justify-center gap-0 px-0',
            )}
            title={collapsed ? (session?.fullName ?? 'Account') : undefined}
            aria-label={collapsed ? `Account: ${session?.fullName ?? 'user'}` : undefined}
          >
            <Avatar size="sm">
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {initials(session?.fullName)}
              </AvatarFallback>
            </Avatar>
            <span className={cn('min-w-0 flex-1', collapsed && 'hidden')}>
              <span className="block truncate text-sm font-semibold text-foreground">
                {session?.fullName}
              </span>
              <span className="block truncate text-xs text-muted-foreground">{session?.email}</span>
            </span>
            <ChevronsUpDown
              className={cn('size-4 shrink-0 text-muted-foreground', collapsed && 'hidden')}
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-64">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <span className="block text-sm font-semibold text-foreground">{session?.fullName}</span>
                <span className="block truncate text-xs font-normal text-muted-foreground">
                  {session?.email}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => goTo('/account/password')} className="py-2">
              <KeyRound className="size-4" />
              Change password
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} variant="destructive">
              <LogOut className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>(readSidebarMode);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_MODE_KEY, sidebarMode);
    } catch {
      // The sidebar still works for this session if storage is unavailable.
    }
  }, [sidebarMode]);

  const toggleSidebar = () => {
    setSidebarMode((mode) => (mode === 'full' ? 'icons' : 'full'));
  };

  const collapsed = sidebarMode === 'icons';

  return (
    <div className="min-h-svh bg-background">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:block',
          collapsed ? 'w-16' : 'w-72',
        )}
      >
        <SidebarContent collapsed={collapsed} onToggleSidebar={toggleSidebar} />
      </aside>

      <div className={cn('min-w-0', collapsed ? 'lg:pl-16' : 'lg:pl-72')}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border/80 bg-background/85 px-4 backdrop-blur-xl lg:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon-lg" className="-ml-1" />}>
              <Menu className="size-5" />
              <span className="sr-only">Open navigation</span>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>

          <Link to="/dashboard" className="inline-flex items-center">
            <img src="/logo.png" alt="ManNa" className="h-12 w-auto" />
          </Link>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <NotificationBell compact />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
