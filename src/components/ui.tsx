import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  Info,
  Loader2,
} from 'lucide-react';
import { Badge } from './ui/badge';
import { Button as ShadcnButton } from './ui/button';
import { Card as ShadcnCard } from './ui/card';
import { Input as ShadcnInput } from './ui/input';
import { Label } from './ui/label';
import { Textarea as ShadcnTextarea } from './ui/textarea';
import { cn } from '../lib/utils';
import type { InvitationStatus, ProjectRole, TaskStatus } from '../types';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

const buttonVariants: Record<ButtonVariant, 'default' | 'outline' | 'destructive' | 'ghost'> = {
  primary: 'default',
  secondary: 'outline',
  danger: 'destructive',
  ghost: 'ghost',
};

const buttonTone: Record<ButtonVariant, string> = {
  primary: 'shadow-sm shadow-primary/20',
  secondary: 'border-primary/15 bg-background text-primary hover:bg-primary/5 hover:text-primary',
  danger: 'bg-destructive text-white hover:bg-destructive/90',
  ghost: 'text-muted-foreground',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonProps) {
  return (
    <ShadcnButton
      type={type}
      variant={buttonVariants[variant]}
      size="lg"
      className={cn('rounded-lg font-medium', buttonTone[variant], className)}
      {...props}
    />
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <ShadcnCard className={cn('gap-0 p-5 shadow-sm shadow-primary/5 ring-border/80', className)}>
      {children}
    </ShadcnCard>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      className="mb-4 flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
      role="alert"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      className="mb-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
      role="status"
    >
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function InfoBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      className="mb-4 flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-3 text-sm text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300"
      role="status"
    >
      <Info className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function Spinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-sm text-muted-foreground">
      <Loader2 className="size-5 animate-spin text-primary" />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      <div className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-primary/10 text-primary">
        <Inbox className="size-5" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && <p className="mx-auto mt-1.5 max-w-lg text-sm leading-6 text-muted-foreground">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

const roleStyles: Record<ProjectRole, string> = {
  Admin: 'border-primary/20 bg-primary/10 text-primary',
  Manager: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
  Member: 'border-border bg-muted text-muted-foreground',
};

export function RoleBadge({ role }: { role: ProjectRole }) {
  return (
    <Badge variant="outline" className={cn('px-2.5 py-0.5 font-semibold', roleStyles[role])}>
      {role}
    </Badge>
  );
}

const taskStatusStyles: Record<TaskStatus, string> = {
  Pending: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
  InProgress: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300',
  ForReview: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300',
  Blocked: 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
  Cancelled: 'border-border bg-muted text-muted-foreground',
};

const taskStatusLabels: Record<TaskStatus, string> = {
  Pending: 'Pending',
  InProgress: 'In progress',
  ForReview: 'For review',
  Blocked: 'Blocked',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
};

export function taskStatusLabel(status: TaskStatus): string {
  return taskStatusLabels[status];
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <Badge variant="outline" className={cn('gap-1.5 px-2.5 py-0.5 font-medium', taskStatusStyles[status])}>
      <span className="size-1.5 rounded-full bg-current" />
      {taskStatusLabels[status]}
    </Badge>
  );
}

const invitationStatusStyles: Record<InvitationStatus, string> = {
  Pending: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
  Accepted: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
  Declined: 'border-border bg-muted text-muted-foreground',
  Expired: 'border-border bg-muted text-muted-foreground',
  Revoked: 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300',
};

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  return (
    <Badge variant="outline" className={cn('px-2.5 py-0.5 font-medium', invitationStatusStyles[status])}>
      {status}
    </Badge>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={htmlFor} className="mb-1.5 text-sm font-medium text-foreground">
        {label}
      </Label>
      {children}
      {hint && <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <ShadcnInput {...props} className={cn('h-9', props.className)} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <ShadcnTextarea {...props} className={cn('min-h-24', props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className = '', ...rest } = props;
  return (
    <select
      className={cn(
        'h-9 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm text-foreground shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...rest}
    />
  );
}
