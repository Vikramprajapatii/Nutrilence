/** Shared formatting helpers for the Super Admin dashboard. */

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso ?? '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatNumber(n: number | null | undefined): string {
  return (n ?? 0).toLocaleString('en-US');
}

export function formatCurrency(n: number | null | undefined): string {
  return `₹${(n ?? 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

/** Truncate long ids / order references for compact table cells. */
export function truncateMiddle(value: string | null | undefined, max = 18): string {
  if (!value) return '—';
  if (value.length <= max) return value;
  const half = Math.floor((max - 3) / 2);
  return `${value.slice(0, half)}…${value.slice(value.length - half)}`;
}
