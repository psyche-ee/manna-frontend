import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Check,
  ChevronsUpDown,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Mail,
  Menu,
  Plus,
  KeyRound,
  Settings,
  Users,
} from 'lucide-react';
import { useAuth } from '../auth';
import { useProjects } from '../projects';
import { NotificationBell } from './NotificationBell';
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
import { cn } from '../lib/utils';

function initials(name: string | undefined): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function navItemClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
    isActive
      ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm shadow-primary/5'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { session, signOut } = useAuth();
  const { projects, activeProject, selectProject } = useProjects();
  const navigate = useNavigate();

  const role = activeProject?.currentUserRole;
  const isAdmin = role === 'Admin';
  const canManage = role === 'Admin' || role === 'Manager';

  const handleSignOut = () => {
    signOut();
    onNavigate?.();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="px-5 pb-2 pt-3">
        <Link to="/dashboard" onClick={onNavigate} className="inline-flex items-center">
          <img src="/logo.png" alt="ManNa" className="h-12 w-auto" />
        </Link>
      </div>

      <div className="px-3">
        {projects.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-xl border border-sidebar-border bg-sidebar px-3 py-2.5 text-left transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                {activeProject?.name.slice(0, 2).toUpperCase() ?? 'P'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Active project
                </span>
                <span className="block truncate text-sm font-semibold text-foreground">
                  {activeProject?.name ?? 'Select a project'}
                </span>
              </span>
              <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Switch project</DropdownMenuLabel>
                {projects.map((project) => (
                  <DropdownMenuItem
                    key={project.id}
                    onClick={() => {
                      selectProject(project.id);
                      navigate('/dashboard');
                      onNavigate?.();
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
              <DropdownMenuItem
                onClick={() => {
                  navigate('/projects/new');
                  onNavigate?.();
                }}
                className="py-2"
              >
                <Plus className="size-4" />
                New project
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button
            className="w-full"
            onClick={() => {
              navigate('/projects/new');
              onNavigate?.();
            }}
          >
            <Plus className="size-4" />
            Create a project
          </Button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {activeProject && (
          <>
            <div className="mb-2 flex items-center justify-between px-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Workspace</p>
              {role && <RoleBadge role={role} />}
            </div>
            <div className="space-y-1">
              <NavLink to="/dashboard" className={navItemClass} onClick={onNavigate}>
                <LayoutDashboard className="size-4" />
                Overview
              </NavLink>
              <NavLink to="/tasks" className={navItemClass} onClick={onNavigate}>
                <ListTodo className="size-4" />
                Tasks
              </NavLink>
              <NavLink to="/members" className={navItemClass} onClick={onNavigate}>
                <Users className="size-4" />
                Members
              </NavLink>
              {canManage && (
                <NavLink to="/activity" className={navItemClass} onClick={onNavigate}>
                  <Activity className="size-4" />
                  Activity
                </NavLink>
              )}
            </div>

            {isAdmin && (
              <>
                <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Administration
                </p>
                <div className="space-y-1">
                  <NavLink to="/invitations" className={navItemClass} onClick={onNavigate}>
                    <Mail className="size-4" />
                    Invitations
                  </NavLink>
                  <NavLink to="/settings" className={navItemClass} onClick={onNavigate}>
                    <Settings className="size-4" />
                    Settings
                  </NavLink>
                </div>
              </>
            )}
          </>
        )}

        <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Account
        </p>
        <div className="space-y-1">
          <NotificationBell onNavigate={onNavigate} />
          <NavLink to="/account/password" className={navItemClass} onClick={onNavigate}>
            <KeyRound className="size-4" />
            Password
          </NavLink>
          {!activeProject && (
            <p className="rounded-xl bg-muted/60 px-3 py-3 text-xs leading-5 text-muted-foreground">
              Create a project or open an invitation to start collaborating.
            </p>
          )}
        </div>
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
            <Avatar size="sm">
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {initials(session?.fullName)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-foreground">{session?.fullName}</span>
              <span className="block truncate text-xs text-muted-foreground">{session?.email}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-64">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <span className="block text-sm font-semibold text-foreground">{session?.fullName}</span>
                <span className="block truncate text-xs font-normal text-muted-foreground">{session?.email}</span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                navigate('/account/password');
                onNavigate?.();
              }}
              className="py-2"
            >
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

  return (
    <div className="min-h-svh bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-sidebar-border lg:block">
        <SidebarContent />
      </aside>

      <div className="lg:pl-72">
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

          <div className="ml-auto">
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
