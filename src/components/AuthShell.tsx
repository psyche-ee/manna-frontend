import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FolderKanban,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Card } from './ui/card';
import { AuthLoadingOverlay } from './AuthLoadingOverlay';
import { ThemeToggle } from './ThemeToggle';
import { BrandLogo } from './BrandLogo';
import { useTheme } from '@/theme-context';

const highlights = [
  {
    icon: FolderKanban,
    title: 'One workspace per project',
    description: 'Tasks, members, and activity stay scoped to the project that owns them.',
  },
  {
    icon: ShieldCheck,
    title: 'Roles that make sense',
    description: 'Admin, Manager, or Member — chosen per project, never globally.',
  },
  {
    icon: Users,
    title: 'Invite with confidence',
    description: 'Single-use invitations, clear permissions, and an audit-friendly history.',
  },
];

export function AuthShell({
  title,
  description,
  children,
  footer,
  busy,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  busy?: { label: string; description?: string };
}) {

  const { resolvedTheme } = useTheme();
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-primary px-12 py-10 text-primary-foreground lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-28 -top-24 size-80 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 size-96 rounded-full bg-golden/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,transparent_0%,rgba(255,255,255,0.06)_45%,transparent_100%)]" />

        <div className="relative flex justify-start">
          <Link
            to="/"
            className="inline-flex"
          >
            <img
              src={resolvedTheme === 'dark' ? '/manna.svg' : '/manna-dark.svg'}
              className="h-16 w-auto"
            />
          </Link>
        </div>

        <div className="relative my-auto max-w-lg py-10">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium">
            <CheckCircle2 className="size-3.5" />
            Project-based collaboration
          </p>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight">
            The calm place for your team to get work done.
          </h1>
          <p className="mt-4 text-base leading-7 text-primary-foreground/80">
            Keep every project, task, and conversation in one focused workspace — with permissions
            that follow the work, not the account.
          </p>

          <ul className="mt-8 space-y-4">
            {highlights.map(({ icon: Icon, title: itemTitle, description: itemDescription }) => (
              <li key={itemTitle} className="flex gap-3">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{itemTitle}</span>
                  <span className="block text-sm leading-6 text-primary-foreground/70">{itemDescription}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-primary-foreground/60">
          © {new Date().getFullYear()} ManNa. Built for teams that ship together.
        </p>
      </aside>

      <main className="flex min-h-svh flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="inline-flex items-center lg:hidden">
            <BrandLogo className="h-12 w-auto" />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link
              to="/"
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Back to home
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-8">
          <div className="w-full max-w-md">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>

            <Card className="relative mt-7 gap-0 overflow-hidden p-6 shadow-xl shadow-primary/5 ring-border/70 sm:p-7">
              {children}
              {busy && <AuthLoadingOverlay label={busy.label} description={busy.description} />}
            </Card>

            {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}
