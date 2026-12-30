import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Layers,
  ListChecks,
  MessageSquare,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '../auth';
import { ThemeToggle } from '../components/ThemeToggle';
import { BrandLogo } from '../components/BrandLogo';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { buttonVariants } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Separator } from '../components/ui/separator';
import { RoleBadge, TaskStatusBadge } from '../components/ui';
import { cn } from '../lib/utils';

const features = [
  {
    icon: FolderKanban,
    title: 'Projects at the center',
    description: 'Every task, member, and update belongs to a project, so context never leaks across teams.',
  },
  {
    icon: ShieldCheck,
    title: 'Project-based roles',
    description: 'Be an Admin in one project and a Member in another. Permissions follow the project, not the account.',
  },
  {
    icon: ListChecks,
    title: 'A workflow that sticks',
    description: 'Assignments, review states, comments, and status history stay attached to the work.',
  },
  {
    icon: Activity,
    title: 'Built-in accountability',
    description: 'Activity logs and status timelines give everyone a clear, shared picture of what changed.',
  },
];

const roles = [
  {
    name: 'Admin' as const,
    icon: ShieldCheck,
    description: 'Owns the project, manages members and invitations, and keeps administration healthy.',
    points: ['Invite Managers and Members', 'Transfer administration safely', 'Manage project settings'],
  },
  {
    name: 'Manager' as const,
    icon: Layers,
    description: 'Keeps delivery moving with full task control and a view of project activity.',
    points: ['Create and assign tasks', 'Approve completed work', 'See project activity'],
  },
  {
    name: 'Member' as const,
    icon: Users,
    description: 'Focuses on assigned work, updates progress, and collaborates through comments.',
    points: ['Update assignment status', 'Submit work for review', 'Comment with context'],
  },
];

const steps = [
  {
    number: '01',
    title: 'Create a project',
    description: 'Start a workspace for the work. You automatically become its Admin.',
  },
  {
    number: '02',
    title: 'Invite your team',
    description: 'Send single-use invitations as Manager or Member. No accidental Admins.',
  },
  {
    number: '03',
    title: 'Move work forward',
    description: 'Assign tasks, review progress, and keep the whole project in sync.',
  },
];

function Brand() {
  return (
    <Link to="/" className="inline-flex items-center">
      <BrandLogo className="h-12 w-auto sm:h-14" />
    </Link>
  );
}

function AppPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl px-4 sm:px-6 lg:px-8">
      <div className="absolute -inset-8 rounded-[2.5rem] bg-gradient-to-tr from-foreground/10 via-foreground/[0.04] to-foreground/10 blur-3xl" />
      <Card className="relative gap-0 overflow-hidden p-0 shadow-2xl shadow-primary/10 ring-border/70">
        <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-3 sm:px-5">
          <span className="size-2.5 rounded-full bg-foreground/25" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/35" />
          <span className="ml-3 rounded-md bg-background px-2 py-0.5 text-[10px] sm:text-[11px] text-muted-foreground ring-1 ring-border/70">
            manna-frontend-pink.vercel.app
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[164px_1fr] gap-0">
          <div className="border-r border-sidebar-border bg-sidebar p-3 sm:p-4 lg:p-3">
            <div className="mb-4 flex items-center px-2">
              <BrandLogo className="h-7 sm:h-8 w-auto" />
            </div>

            <div className="mb-4 rounded-lg border border-sidebar-border bg-background px-2 py-2">
              <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                Project
              </p>
              <p className="truncate text-xs font-semibold">Website redesign</p>
            </div>

            <div className="space-y-1 text-xs">
              {[
                { icon: LayoutIcon, label: 'Overview', active: true },
                { icon: ListChecks, label: 'Tasks' },
                { icon: Users, label: 'Members' },
                { icon: Activity, label: 'Activity' },
              ].map(({ icon: Icon, label, active }) => (
                <div
                  key={label}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-2 py-1.5',
                    active ? 'bg-brand/10 font-medium text-brand' : 'text-muted-foreground',
                  )}
                >
                  <Icon className="size-3.5" />
                  {label}
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 sm:p-4 lg:p-5">
            <div className="mb-3 sm:mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm sm:text-base font-semibold">Website redesign</p>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground">
                  Project overview and quick actions.
                </p>
              </div>
              <RoleBadge role="Admin" />
            </div>

            <div className="mb-3 sm:mb-4 grid grid-cols-3 gap-2 sm:gap-2">
              {[
                { label: 'Members', value: '8' },
                { label: 'Tasks', value: '24' },
                { label: 'On track', value: '87%', valueClass: 'text-brand' },
              ].map(({ label, value, valueClass }) => (
                <div key={label} className="rounded-lg border bg-card px-2 sm:px-2.5 py-2">
                  <p className="text-[9px] text-muted-foreground">{label}</p>
                  <p className={`text-xs sm:text-sm font-semibold ${valueClass ?? ''}`}>{value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2 sm:space-y-2">
              {[
                { title: 'Polish onboarding flow', status: 'InProgress' as const, initials: 'AL' },
                { title: 'Review design tokens', status: 'ForReview' as const, initials: 'GH' },
                { title: 'Publish launch notes', status: 'Completed' as const, initials: 'AT' },
              ].map(({ title, status, initials }) => (
                <div
                  key={title}
                  className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2"
                >
                  <span className="grid size-5 sm:size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-[8px] sm:text-[9px] font-bold text-primary">
                    {initials}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs sm:text-xs font-medium">{title}</span>
                  <TaskStatusBadge status={status} />
                </div>
              ))}
            </div>

            <div className="mt-3 sm:mt-4 flex items-center gap-2 rounded-lg bg-primary/5 px-3 py-2 text-[10px] sm:text-[11px] text-primary">
              <MessageSquare className="size-3 sm:size-3.5" />
              3 new comments on this project
            </div>
          </div>
        </div>
      </Card>

      <div className="absolute -bottom-5 -left-1 sm:-left-3 md:-left-5 items-center gap-2 rounded-xl border bg-background px-2 sm:px-3 py-1.5 sm:py-2 shadow-lg shadow-primary/10 flex">
        <span className="grid size-5 sm:size-7 place-items-center rounded-full bg-foreground/10 text-foreground">
          <CheckCircle2 className="size-3 sm:size-4" />
        </span>
        <div className="hidden sm:flex flex-col">
          <p className="text-[10px] sm:text-xs font-medium text-muted-foreground">
            Invitation accepted
          </p>
          <p className="text-[9px] sm:text-xs font-semibold">Manager · Website redesign</p>
        </div>
      </div>
    </div>
  );
}

function LayoutIcon({ className }: { className?: string }) {
  return <FolderKanban className={className} />;
}

export default function Landing() {
  const { session } = useAuth();
  const primaryTarget = session ? '/dashboard' : '/register';

  return (
    <div className="min-h-svh overflow-x-hidden bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Brand />
          <nav className="ml-6 hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#roles" className="transition-colors hover:text-foreground">Roles</a>
            <a href="#workflow" className="transition-colors hover:text-foreground">How it works</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {session ? (
              <>
                <span className="hidden text-sm text-muted-foreground sm:inline">
                  Hi, {session.fullName.split(' ')[0]}
                </span>
                <Link to="/dashboard" className={cn(buttonVariants({ size: 'lg' }), 'shadow-sm shadow-primary/20')}>
                  Open workspace
                  <ArrowRight className="size-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={cn(buttonVariants({ variant: 'ghost', size: 'lg' }), 'hidden sm:inline-flex')}
                >
                  Sign in
                </Link>
                <Link to="/register" className={cn(buttonVariants({ size: 'lg' }), 'shadow-sm shadow-primary/20')}>
                  Get started
                  <ArrowRight className="size-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 top-32 -z-10 size-72 rounded-full bg-foreground/[0.06] blur-3xl" />

          <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:px-8 lg:pb-28">
            <div>
              <Badge variant="outline" className="mb-5 gap-1.5 border-primary/20 bg-primary/5 px-3 py-1 text-primary">
                <Zap className="size-3.5" />
                Project-based collaboration, minus the chaos
              </Badge>

              <h1 className="max-w-2xl text-4xl font-semibold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Work together.
                <span className="block text-muted-foreground">
                  Stay in your lane.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                ManNa gives every project its own space, roles, and rhythm. Create a project, become
                its Admin, and invite the right people with permissions that actually fit the work.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to={primaryTarget}
                  className={cn(buttonVariants({ size: 'lg' }), 'h-11 px-5 text-base shadow-lg shadow-primary/20')}
                >
                  {session ? 'Open your workspace' : 'Start your first project'}
                  <ArrowRight className="size-4" />
                </Link>
                <a
                  href="#features"
                  className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-11 bg-background px-5 text-base')}
                >
                  See how it works
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {['No global roles', 'Single-use invitations', 'Server-enforced permissions'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-foreground/70" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <AppPreview />
          </div>
        </section>

        <section id="features" className="border-y bg-card/60">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Everything in context</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                A workspace designed around the project.
              </h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                No global role switcher. No guessing who can do what. Just clear, project-scoped
                collaboration from the first task to the final review.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="gap-0 p-5 transition-shadow hover:shadow-md hover:shadow-primary/5">
                  <span className="mb-4 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="roles" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div className="lg:sticky lg:top-24">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Roles with purpose</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                The right access, every time.
              </h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                Choose a role per project. The same person can lead one project and contribute to
                another without a single global setting.
              </p>
              <Separator className="my-6" />
              <p className="text-sm leading-6 text-muted-foreground">
                Every project keeps at least one Admin. Administration transfers are explicit, and
                invitations can never create another Admin by accident.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {roles.map(({ name, icon: Icon, description, points }) => (
                <Card key={name} className="gap-0 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <RoleBadge role={name} />
                  </div>
                  <h3 className="text-base font-semibold">{name}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                  <ul className="mt-4 space-y-2">
                    {points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-foreground/70" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="workflow" className="border-y bg-muted/50">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
                From idea to done
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl text-foreground">
                Three steps to a calmer project.
              </h2>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {steps.map(({ number, title, description }) => (
                <div
                  key={number}
                  className="rounded-2xl border border-border bg-card p-5 backdrop-blur-sm"
                >
                  <p className="text-sm font-semibold text-muted-foreground">{number}</p>
                  <h3 className="mt-3 text-lg font-semibold text-foreground">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                </div>
              ))}
            </div>

            <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card p-6 backdrop-blur-sm sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="flex -space-x-1">
                  {['AL', 'GH', 'AT', 'MK'].map((initials) => (
                    <Avatar key={initials} className="ring-2 ring-background">
                      <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                </div>
                <div>
                  <p className="font-semibold text-foreground">Ready when your team is.</p>
                  <p className="text-sm text-muted-foreground">
                    Create a project and invite your first collaborator.
                  </p>
                </div>
              </div>
              <Link
                to={primaryTarget}
                className={cn(
                  buttonVariants({ size: 'lg' }),
                  'h-11 bg-primary px-5 text-base text-primary-foreground hover:bg-primary/90',
                )}
              >
                {session ? 'Open workspace' : 'Get started free'}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <Brand />
        <p>Project-based collaboration for teams that care about the details.</p>
        <div className="flex items-center gap-4">
          <Link to="/login" className="transition-colors hover:text-foreground">Sign in</Link>
          <Link to="/register" className="transition-colors hover:text-foreground">Create account</Link>
        </div>
      </footer>
    </div>
  );
}
