import {
  forwardRef, type ButtonHTMLAttributes, type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { Inbox, Loader2, type LucideIcon } from 'lucide-react';
import { cx } from '../../utils/cx';

/* ---------- Buttons ---------- */
const variants = {
  primary: 'bg-navy text-white hover:bg-navy/90',
  accent: 'bg-teal text-white hover:bg-teal/90',
  success: 'bg-success text-white hover:bg-success/90',
  danger: 'bg-danger text-white hover:bg-danger/90',
  outline: 'border border-line bg-white text-ink hover:bg-slate-50',
  ghost: 'text-ink hover:bg-slate-100',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: 'sm' | 'md';
  icon?: LucideIcon;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon: Icon, className, children, ...rest }, ref,
) {
  return (
    <button
      ref={ref}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  );
});

/* ---------- Cards ---------- */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-lg border border-line bg-white shadow-sm', className)}>{children}</div>;
}

export function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-line px-4 py-3">
      <h3 className="text-sm font-semibold text-navy">{title}</h3>
      {action}
    </div>
  );
}

/* ---------- Badges ---------- */
const tones = {
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-danger/10 text-danger',
  info: 'bg-teal/10 text-teal',
  neutral: 'bg-slate-100 text-slate-600',
  navy: 'bg-navy/10 text-navy',
};

export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', tones[tone])}>
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, keyof typeof tones> = {
  pending: 'warning', verified: 'info', approved: 'success', rejected: 'danger', cancelled: 'neutral',
  exited: 'info', returned: 'success', completed: 'neutral',
  available: 'success', occupied: 'warning', maintenance: 'danger',
  open: 'warning', assigned: 'info', in_progress: 'navy', resolved: 'success', closed: 'neutral',
  low: 'neutral', medium: 'info', high: 'warning', critical: 'danger',
};

export function StatusBadge({ status }: { status: string }) {
  const label = status.replace('_', ' ');
  return <Badge tone={STATUS_TONE[status] ?? 'neutral'}>{label.charAt(0).toUpperCase() + label.slice(1)}</Badge>;
}

/* ---------- Forms ---------- */
export const inputCls =
  'w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal disabled:bg-slate-50';

export function Field({
  label, error, hint, children,
}: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-ink">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}

/* ---------- Page chrome ---------- */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold text-navy">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const statTones = { navy: 'bg-navy/10 text-navy', teal: 'bg-teal/10 text-teal', warning: 'bg-warning/10 text-warning', danger: 'bg-danger/10 text-danger', success: 'bg-success/10 text-success' };

export function StatCard({
  label, value, icon: Icon, to, tone = 'navy', hint,
}: { label: string; value: string | number; icon: LucideIcon; to?: string; tone?: keyof typeof statTones; hint?: string }) {
  const body = (
    <div className="flex items-center gap-3 p-4">
      <div className={cx('rounded-md p-2.5', statTones[tone])}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="text-2xl font-semibold text-navy">{value}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
  return to ? (
    <Link to={to} className="block rounded-lg border border-line bg-white shadow-sm transition hover:border-teal hover:shadow">
      {body}
    </Link>
  ) : (
    <Card>{body}</Card>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <Inbox className="mb-2 h-8 w-8 text-slate-300" />
      <p className="text-sm font-medium text-ink">{title}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500" role="status">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  );
}

export function RecentList({
  items, empty,
}: { items: { id: string; title: string; meta?: string; badge?: ReactNode }[]; empty: string }) {
  if (!items.length) return <EmptyState title={empty} />;
  return (
    <ul className="divide-y divide-line">
      {items.map((i) => (
        <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{i.title}</p>
            {i.meta && <p className="truncate text-xs text-slate-500">{i.meta}</p>}
          </div>
          {i.badge}
        </li>
      ))}
    </ul>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-warning">
      <strong>Demo note:</strong> {children}
    </div>
  );
}
