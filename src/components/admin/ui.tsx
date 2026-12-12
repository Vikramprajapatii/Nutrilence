import React from 'react';
import {
  Search,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
  RefreshCw,
  Inbox,
  TrendingUp,
} from 'lucide-react';

/* ──────────────────────────────────────────────────────────────────────────
 * Admin UI primitives.
 *
 * Visual theme follows the green reference: light page, white cards with a
 * soft sage border, emerald accents, rounded corners and generous spacing.
 * ────────────────────────────────────────────────────────────────────────── */

/** Shared card shell: white surface, soft border, subtle elevation. */
const CARD =
  'bg-white rounded-2xl border border-[#E6EDE8] shadow-[0_1px_2px_rgba(16,40,26,0.05)]';

const FOCUS =
  'focus:outline-hidden focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20';

/* ── Card ─────────────────────────────────────────────────────────────────── */

export const Card: React.FC<{
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}> = ({ title, description, action, className = '', bodyClassName = '', children }) => (
  <div className={`${CARD} p-5 sm:p-5 ${className}`}>
    {(title || action) && (
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          {title && (
            <h3 className="text-sm font-bold text-neutral-900 tracking-tight">{title}</h3>
          )}
          {description && <p className="text-[11px] text-neutral-400 mt-0.5">{description}</p>}
        </div>
        {action}
      </div>
    )}
    <div className={bodyClassName}>{children}</div>
  </div>
);

/* ── Stat card ────────────────────────────────────────────────────────────── */

const STAT_ACCENTS: Record<string, string> = {
  emerald: 'bg-emerald-50 text-emerald-600',
  sky: 'bg-sky-50 text-sky-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
  neutral: 'bg-neutral-100 text-neutral-600',
  violet: 'bg-violet-50 text-violet-600',
};

export const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  hint?: string;
  accent?: keyof typeof STAT_ACCENTS;
  trend?: boolean;
}> = ({ label, value, icon, hint, accent = 'emerald', trend = true }) => (
  <div className={`${CARD} p-4`}>
    <div className="flex items-center gap-3.5">
      <span
        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
          STAT_ACCENTS[accent]
        }`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-neutral-500 truncate">{label}</div>
        <div className="mt-0.5 text-[22px] leading-tight font-bold text-neutral-900 tabular-nums truncate">
          {value}
        </div>
        {hint && (
          <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
            {trend && <TrendingUp size={12} className="shrink-0" />}
            <span className="truncate">{hint}</span>
          </div>
        )}
      </div>
    </div>
  </div>
);

/* ── States ───────────────────────────────────────────────────────────────── */

export const EmptyState: React.FC<{
  title?: string;
  description?: string;
  icon?: React.ReactNode;
}> = ({ title = 'No data yet', description, icon }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4">
    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center mb-3">
      {icon ?? <Inbox size={22} />}
    </div>
    <p className="text-sm font-bold text-neutral-800">{title}</p>
    {description && <p className="text-xs text-neutral-500 mt-1 max-w-sm">{description}</p>}
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4">
    <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mb-3">
      <AlertCircle size={22} />
    </div>
    <p className="text-sm font-bold text-neutral-800">Something went wrong</p>
    <p className="text-xs text-neutral-500 mt-1 max-w-sm">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
      >
        <RefreshCw size={13} />
        Retry
      </button>
    )}
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 5,
}) => (
  <div className="animate-pulse space-y-3 py-2" aria-hidden="true">
    {Array.from({ length: rows }).map((_, r) => (
      <div key={r} className="flex items-center gap-4">
        {Array.from({ length: cols }).map((_, c) => (
          <div
            key={c}
            className="h-3.5 rounded-full bg-neutral-100"
            style={{ flex: c === 0 ? 2 : 1 }}
          />
        ))}
      </div>
    ))}
  </div>
);

/* ── Inputs ───────────────────────────────────────────────────────────────── */

export const SearchInput: React.FC<{
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ value, onChange, placeholder = 'Search…' }) => (
  <div className="relative flex-1 min-w-0">
    <Search
      size={15}
      className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none"
    />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full pl-9 pr-3 py-2.5 bg-white rounded-xl border border-[#E1E9E3] text-xs font-medium text-neutral-800 placeholder:text-neutral-400 transition-colors ${FOCUS}`}
    />
  </div>
);

export const SelectField: React.FC<{
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  ariaLabel?: string;
}> = ({ value, onChange, options, ariaLabel }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    aria-label={ariaLabel}
    className={`px-3 py-2.5 bg-white rounded-xl border border-[#E1E9E3] text-xs font-semibold text-neutral-700 transition-colors cursor-pointer ${FOCUS}`}
  >
    {options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
  </select>
);

export const DateField: React.FC<{
  value: string;
  onChange: (v: string) => void;
  ariaLabel?: string;
}> = ({ value, onChange, ariaLabel }) => (
  <input
    type="date"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    aria-label={ariaLabel}
    className={`px-3 py-2.5 bg-white rounded-xl border border-[#E1E9E3] text-xs font-semibold text-neutral-700 transition-colors ${FOCUS}`}
  />
);

/* ── Badges ───────────────────────────────────────────────────────────────── */

const BADGE_TONES: Record<string, string> = {
  neutral: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  rose: 'bg-rose-50 text-rose-700 border-rose-100',
  sky: 'bg-sky-50 text-sky-700 border-sky-100',
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: keyof typeof BADGE_TONES;
}> = ({ children, tone = 'neutral' }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${BADGE_TONES[tone]}`}
  >
    {children}
  </span>
);

export const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || '').toLowerCase();
  const tone: keyof typeof BADGE_TONES =
    s === 'paid' || s === 'deleted' || s === 'active'
      ? 'emerald'
      : s === 'pending' || s === 'reviewed'
        ? 'amber'
        : s === 'rejected' || s === 'expired' || s === 'failed'
          ? 'rose'
          : 'neutral';
  return <Badge tone={tone}>{status || 'unknown'}</Badge>;
};

/* ── Pagination ───────────────────────────────────────────────────────────── */

export const Pagination: React.FC<{
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (p: number) => void;
}> = ({ page, pageSize, total, onPageChange }) => {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 mt-2 border-t border-[#EEF3EF]">
      <p className="text-[11px] text-neutral-500">
        Showing <span className="font-semibold text-neutral-800 tabular-nums">{from}</span>–
        <span className="font-semibold text-neutral-800 tabular-nums">{to}</span> of{' '}
        <span className="font-semibold text-neutral-800 tabular-nums">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E1E9E3] bg-white text-xs font-semibold text-neutral-700 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-neutral-700 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft size={14} />
          Prev
        </button>
        <span className="text-[11px] font-semibold text-neutral-500 tabular-nums px-1">
          {page} / {pages}
        </span>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E1E9E3] bg-white text-xs font-semibold text-neutral-700 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-neutral-700 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Next
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};

/* ── Modal (for read-only detail views) ───────────────────────────────────── */

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, children, footer }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#0B1F16]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#E6EDE8] max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#EEF3EF] mb-4">
          <h3 className="text-sm font-bold text-neutral-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        {children}
        {footer && <div className="pt-4 mt-4 border-t border-[#EEF3EF]">{footer}</div>}
      </div>
    </div>
  );
};

/* ── Detail row helper ────────────────────────────────────────────────────── */

export const DetailRow: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className="flex items-start justify-between gap-4 py-2 border-b border-[#EEF3EF] last:border-0">
    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 pt-0.5">
      {label}
    </span>
    <span className="text-xs font-medium text-neutral-800 text-right break-words min-w-0">
      {children}
    </span>
  </div>
);
