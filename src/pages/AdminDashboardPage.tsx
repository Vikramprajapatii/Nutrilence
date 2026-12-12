import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  LayoutDashboard,
  Users,
  ScanLine,
  UtensilsCrossed,
  Droplets,
  TrendingDown,
  Gauge,
  CreditCard,
  UserMinus,
  Settings as SettingsIcon,
  ArrowLeft,
  ArrowRight,
  Menu,
  X,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Sparkles,
  Activity,
  IndianRupee,
  Loader2,
  CalendarDays,
  BarChart3,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { adminService } from '../services/adminService';
import { NUTRILENS_LOGO } from '../services/storageService';
import type {
  AdminOverview,
  AdminUserRow,
  AdminFoodAnalysis,
  AdminDiaryEntry,
  AdminWaterLog,
  AdminWeightEntry,
  AdminScanUsage,
  AdminPayment,
  AdminDeletionRequest,
  AdminPaged,
  AdminWaterResult,
  AdminWeightResult,
  AdminScanResult,
  AdminPaymentsResult,
} from '../services/adminService';
import {
  Card,
  StatCard,
  EmptyState,
  ErrorState,
  TableSkeleton,
  SearchInput,
  SelectField,
  DateField,
  Badge,
  StatusPill,
  Pagination,
  Modal,
  DetailRow,
} from '../components/admin/ui';
import { useAdminList, useDebounced } from '../components/admin/useAdminList';
import {
  formatDate,
  formatDateTime,
  formatShortDate,
  formatNumber,
  formatCurrency,
} from '../components/admin/adminFormat';

/* ──────────────────────────────────────────────────────────────────────────
 * Super Admin Dashboard
 *
 * Layout follows the admin reference (dark sidebar, header, KPI row, charts,
 * tables, status footer). Visual theme follows the green reference: light page,
 * white cards with a soft sage border, emerald accents.
 *
 * Access is decided by a server-verified RPC (`admin_me` → `is_admin()`); a
 * signed-in non-admin only ever sees the Access Denied screen. Every data
 * request below is authorised again inside the database.
 * ────────────────────────────────────────────────────────────────────────── */

type SectionKey =
  | 'overview'
  | 'users'
  | 'analyses'
  | 'diary'
  | 'water'
  | 'weight'
  | 'scans'
  | 'payments'
  | 'deletions'
  | 'settings';

const PAGE_SIZE = 20;

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#0B1F16',
  borderRadius: '12px',
  border: 'none',
  color: '#fff',
  fontSize: '12px',
};

/* ── Small local data hook (single-shot, reloadable) ─────────────────────── */

function useAsyncData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadRef
      .current()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e: unknown) => {
        if (active)
          setError((e as { message?: string })?.message || 'Failed to load data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [nonce]);

  return { data, loading, error, reload: () => setNonce((n) => n + 1) };
}

/* ── Table primitives ────────────────────────────────────────────────────── */

interface Column<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => React.ReactNode;
}

function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  loading,
  dense = false,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  dense?: boolean;
}) {
  const cellPad = dense ? 'px-2 py-2.5' : 'px-3 py-3';
  const headPad = dense ? 'px-2 py-2' : 'px-3 py-2.5';
  if (loading) return <TableSkeleton cols={columns.length} />;
  if (rows.length === 0)
    return (
      <EmptyState
        title="No records found"
        description="There is nothing to show for the current search or filters."
      />
    );
  return (
    <div className={`overflow-x-auto ${dense ? '-mx-1' : '-mx-5 sm:mx-0'}`}>
      <table
        className={`w-full text-left border-collapse ${dense ? 'min-w-[380px]' : 'min-w-[720px]'}`}
      >
        <thead>
          <tr className="border-b border-[#EEF3EF]">
            {columns.map((c) => (
              <th
                key={c.key}
                className={`${headPad} text-[10px] font-bold uppercase tracking-wider text-neutral-400 whitespace-nowrap ${c.className ?? ''}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2F6F3]">
          {rows.map((row, i) => (
            <tr
              key={rowKey(row, i)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`text-xs transition-colors ${
                onRowClick ? 'cursor-pointer hover:bg-emerald-50/40' : 'hover:bg-emerald-50/25'
              }`}
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`${cellPad} align-top text-neutral-700 ${c.className ?? ''}`}
                >
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const UserCell: React.FC<{ name?: string | null; email?: string | null }> = ({
  name,
  email,
}) => (
  <div className="min-w-0">
    <div className="font-semibold text-neutral-900 truncate max-w-[190px]">{name || '—'}</div>
    <div className="text-[11px] text-neutral-400 truncate max-w-[190px]">{email || '—'}</div>
  </div>
);

/* ── Shared bits ─────────────────────────────────────────────────────────── */

const SectionHeading: React.FC<{
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
    <div className="flex items-center gap-3 min-w-0">
      {icon && (
        <span className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-neutral-900 truncate">
          {title}
        </h1>
        <p className="text-xs text-neutral-500 mt-0.5">{description}</p>
      </div>
    </div>
    {action}
  </div>
);

const FilterBar: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex flex-col sm:flex-row gap-2.5 mb-4">{children}</div>
);

const RangePill: React.FC<{ label: string }> = ({ label }) => (
  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E1E9E3] bg-white text-[11px] font-semibold text-neutral-600 whitespace-nowrap">
    <CalendarDays size={12} className="text-neutral-400" />
    {label}
  </span>
);

const ViewAll: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer shrink-0"
  >
    View All
    <ArrowRight size={12} />
  </button>
);

const formatConfidence = (v: number | null | undefined): string => {
  if (v == null) return '—';
  const pct = v <= 1 ? v * 100 : v;
  return `${Math.round(pct)}%`;
};

const pretty = (v: string | null | undefined): string =>
  v ? v.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '—';

/* ── Overview ────────────────────────────────────────────────────────────── */

const OverviewSection: React.FC<{ onNavigate: (s: SectionKey) => void }> = ({
  onNavigate,
}) => {
  const { data, loading, error, reload } = useAsyncData<AdminOverview>(() =>
    adminService.overview()
  );

  if (loading)
    return (
      <Card>
        <TableSkeleton rows={9} cols={6} />
      </Card>
    );
  if (error || !data)
    return (
      <Card>
        <ErrorState message={error || 'Unable to load the overview.'} onRetry={reload} />
      </Card>
    );

  const s = data.stats;
  const total = s.total_users || 0;
  const proPct = total ? Math.round((s.pro_users / total) * 100) : 0;
  const freePct = total ? Math.round((s.free_users / total) * 100) : 0;
  const avgAnalyses = total ? (s.total_analyses / total).toFixed(1) : '0.0';

  const regData = data.registration_chart.map((p) => ({
    label: formatShortDate(p.date),
    count: p.count,
  }));
  const analysisData = data.analysis_chart.map((p) => ({
    label: formatShortDate(p.date),
    count: p.count,
  }));
  const planData = [
    { name: 'Free', value: s.free_users, color: '#86EFAC' },
    { name: 'Pro', value: s.pro_users, color: '#16A34A' },
  ];

  return (
    <div className="space-y-5">
      <SectionHeading
        icon={<BarChart3 size={20} />}
        title="Admin Dashboard"
        description="Monitor and manage your NutriLens platform"
        action={<RangePill label="Last 30 days" />}
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Total Users"
          value={formatNumber(s.total_users)}
          icon={<Users size={19} />}
          hint={`${proPct}% on Pro plan`}
          accent="emerald"
        />
        <StatCard
          label="Free Users"
          value={formatNumber(s.free_users)}
          icon={<UserPlus size={19} />}
          hint={`${freePct}% of all users`}
          accent="sky"
        />
        <StatCard
          label="Pro Users"
          value={formatNumber(s.pro_users)}
          icon={<Sparkles size={19} />}
          hint={`${proPct}% of all users`}
          accent="violet"
        />
        <StatCard
          label="Food Analyses"
          value={formatNumber(s.total_analyses)}
          icon={<ScanLine size={19} />}
          hint={`${avgAnalyses} per user`}
          accent="emerald"
        />
        <StatCard
          label="Scans Today"
          value={formatNumber(s.scans_today)}
          icon={<Activity size={19} />}
          hint="Analyses recorded today"
          trend={false}
          accent="amber"
        />
        <StatCard
          label="Total Payments"
          value={formatNumber(s.total_payments)}
          icon={<IndianRupee size={19} />}
          hint={`${formatCurrency(s.paid_amount)} collected`}
          accent="emerald"
        />
        <StatCard
          label="Deletion Requests"
          value={formatNumber(s.total_deletion_requests)}
          icon={<UserMinus size={19} />}
          hint="Manual review queue"
          trend={false}
          accent="rose"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card
          title="User Registration Trend"
          description="New accounts per day"
          action={<RangePill label="Last 30 days" />}
        >
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={regData} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="admRegGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF3EE" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(val: any) => [val, 'Signups']} />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#admRegGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="User Plan Distribution" description="Free vs Pro split">
          {total === 0 ? (
            <EmptyState title="No users yet" />
          ) : (
            <div className="h-52 flex flex-col items-center justify-center">
              <div className="h-36 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={planData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={64}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {planData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 mt-2">
                {planData.map((d) => (
                  <span
                    key={d.name}
                    className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600"
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                    {d.name} · <span className="tabular-nums text-neutral-900">{d.value}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card
          title="Food Analysis Activity"
          description="Analyses per day"
          action={<RangePill label="Last 14 days" />}
        >
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysisData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF3EE" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <Tooltip
                  cursor={{ fill: '#F2F8F4', radius: 8 }}
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(val: any) => [val, 'Analyses']}
                />
                <Bar
                  dataKey="count"
                  fill="#22C55E"
                  fillOpacity={0.9}
                  radius={[4, 4, 0, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card
          title="Recent Registered Users"
          action={<ViewAll onClick={() => onNavigate('users')} />}
        >
          <DataTable
            dense
            columns={[
              {
                key: 'name',
                header: 'Name',
                render: (u: AdminOverview['recent_users'][number]) => (
                  <span className="font-semibold text-neutral-900">{u.display_name || '—'}</span>
                ),
              },
              {
                key: 'email',
                header: 'Email',
                render: (u) => (
                  <span className="block truncate max-w-[150px]">{u.email || '—'}</span>
                ),
              },
              {
                key: 'plan',
                header: 'Plan',
                render: (u) => (
                  <Badge tone={u.plan === 'pro' ? 'emerald' : 'neutral'}>{u.plan}</Badge>
                ),
              },
              { key: 'joined', header: 'Joined', render: (u) => formatDate(u.registered_at) },
            ]}
            rows={data.recent_users}
            rowKey={(u) => u.id}
          />
        </Card>

        <Card
          title="Recent Payments"
          action={<ViewAll onClick={() => onNavigate('payments')} />}
        >
          <DataTable
            dense
            columns={[
              {
                key: 'user',
                header: 'User',
                render: (p: AdminOverview['recent_payments'][number]) => (
                  <span className="block truncate max-w-[150px]">{p.email || p.order_id}</span>
                ),
              },
              {
                key: 'amount',
                header: 'Amount',
                className: 'tabular-nums font-semibold text-neutral-900',
                render: (p) => formatCurrency(p.amount),
              },
              { key: 'status', header: 'Status', render: (p) => <StatusPill status={p.status} /> },
              {
                key: 'date',
                header: 'Date',
                render: (p) => formatDate(p.paid_at || p.created_at),
              },
            ]}
            rows={data.recent_payments}
            rowKey={(p) => p.order_id}
          />
        </Card>

        <Card
          title="Deletion Requests"
          action={<ViewAll onClick={() => onNavigate('deletions')} />}
        >
          <DataTable
            dense
            columns={[
              {
                key: 'user',
                header: 'User',
                render: (d: AdminOverview['recent_deletions'][number]) => (
                  <span className="font-semibold text-neutral-900">{d.full_name || '—'}</span>
                ),
              },
              {
                key: 'email',
                header: 'Email',
                render: (d) => (
                  <span className="block truncate max-w-[150px]">{d.email}</span>
                ),
              },
              { key: 'status', header: 'Status', render: (d) => <StatusPill status={d.status} /> },
            ]}
            rows={data.recent_deletions}
            rowKey={(d) => d.id}
          />
        </Card>
      </div>
    </div>
  );
};

/* ── Users ───────────────────────────────────────────────────────────────── */

const UsersSection: React.FC = () => {
  const [search, setSearch] = useState('');
  const [plan, setPlan] = useState<'all' | 'free' | 'pro'>('all');
  const [selected, setSelected] = useState<AdminUserRow | null>(null);
  const ds = useDebounced(search);

  const { items, total, loading, error, page, setPage, refresh } = useAdminList<
    AdminUserRow,
    AdminPaged<AdminUserRow>
  >(`users|${ds}|${plan}`, (limit, offset) =>
    adminService.users({ search: ds, plan, limit, offset })
  );

  const columns: Column<AdminUserRow>[] = [
    { key: 'user', header: 'User', render: (u) => <UserCell name={u.display_name} email={u.email} /> },
    { key: 'joined', header: 'Joined', render: (u) => formatDate(u.registered_at) },
    {
      key: 'plan',
      header: 'Plan',
      render: (u) => <Badge tone={u.is_pro ? 'emerald' : 'neutral'}>{u.is_pro ? 'Pro' : 'Free'}</Badge>,
    },
    {
      key: 'expiry',
      header: 'Pro Expiry',
      render: (u) => (u.pro_expires_at ? formatDate(u.pro_expires_at) : '—'),
    },
    { key: 'goal', header: 'Goal', render: (u) => pretty(u.goal_type) },
    {
      key: 'onboarding',
      header: 'Profile',
      render: (u) =>
        u.onboarding_completed ? (
          <Badge tone="sky">Complete</Badge>
        ) : (
          <Badge tone="amber">Pending</Badge>
        ),
    },
  ];

  return (
    <div>
      <SectionHeading
        icon={<Users size={20} />}
        title="Users"
        description="Every registered account. Click a row for the full profile."
      />
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or email…" />
        <SelectField
          ariaLabel="Filter by plan"
          value={plan}
          onChange={(v) => setPlan(v as 'all' | 'free' | 'pro')}
          options={[
            { value: 'all', label: 'All plans' },
            { value: 'free', label: 'Free' },
            { value: 'pro', label: 'Pro' },
          ]}
        />
      </FilterBar>
      <Card title="Registered Users" description={`${formatNumber(total)} accounts`}>
        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={items}
              loading={loading}
              rowKey={(u) => u.id}
              onRowClick={setSelected}
            />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="User details">
        {selected && (
          <div>
            <DetailRow label="Name">{selected.display_name || '—'}</DetailRow>
            <DetailRow label="Email">{selected.email || '—'}</DetailRow>
            <DetailRow label="User ID">{selected.id}</DetailRow>
            <DetailRow label="Registered">{formatDateTime(selected.registered_at)}</DetailRow>
            <DetailRow label="Plan">
              <Badge tone={selected.is_pro ? 'emerald' : 'neutral'}>
                {selected.is_pro ? 'Pro' : 'Free'}
              </Badge>
            </DetailRow>
            <DetailRow label="Pro expiry">
              {selected.pro_expires_at ? formatDateTime(selected.pro_expires_at) : '—'}
            </DetailRow>
            <DetailRow label="Gender">{selected.gender || '—'}</DetailRow>
            <DetailRow label="Age">{selected.age ?? '—'}</DetailRow>
            <DetailRow label="Height">{selected.height_cm ? `${selected.height_cm} cm` : '—'}</DetailRow>
            <DetailRow label="Current weight">
              {selected.current_weight_kg ? `${selected.current_weight_kg} kg` : '—'}
            </DetailRow>
            <DetailRow label="Target weight">
              {selected.target_weight_kg ? `${selected.target_weight_kg} kg` : '—'}
            </DetailRow>
            <DetailRow label="Goal">{pretty(selected.goal_type)}</DetailRow>
            <DetailRow label="Activity">{pretty(selected.activity_level)}</DetailRow>
            <DetailRow label="Onboarding">
              {selected.onboarding_completed ? 'Completed' : 'Pending'}
            </DetailRow>
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ── Food Analyses ───────────────────────────────────────────────────────── */

const AnalysesSection: React.FC = () => {
  const [search, setSearch] = useState('');
  const ds = useDebounced(search);
  const { items, total, loading, error, page, setPage, refresh } = useAdminList<
    AdminFoodAnalysis,
    AdminPaged<AdminFoodAnalysis>
  >(`analyses|${ds}`, (limit, offset) =>
    adminService.foodAnalyses({ search: ds, limit, offset })
  );

  const columns: Column<AdminFoodAnalysis>[] = [
    { key: 'user', header: 'User', render: (a) => <UserCell name={a.display_name} email={a.email} /> },
    { key: 'food', header: 'Food', render: (a) => a.food_name || '—' },
    {
      key: 'cal',
      header: 'Calories',
      className: 'tabular-nums',
      render: (a) => (a.total_calories != null ? `${Math.round(a.total_calories)} kcal` : '—'),
    },
    {
      key: 'macros',
      header: 'P / C / F',
      className: 'tabular-nums whitespace-nowrap',
      render: (a) =>
        `${Math.round(a.protein_g ?? 0)}g / ${Math.round(a.carbs_g ?? 0)}g / ${Math.round(a.fat_g ?? 0)}g`,
    },
    {
      key: 'conf',
      header: 'Confidence',
      className: 'tabular-nums',
      render: (a) => formatConfidence(a.confidence_score),
    },
    { key: 'when', header: 'Analyzed', render: (a) => formatDateTime(a.analyzed_at) },
  ];

  return (
    <div>
      <SectionHeading
        icon={<ScanLine size={20} />}
        title="Food Analyses"
        description="Every AI food photo analysis across all accounts."
      />
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search by user or food name…" />
      </FilterBar>
      <Card title="Analyses" description={`${formatNumber(total)} total`}>
        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <DataTable columns={columns} rows={items} loading={loading} rowKey={(a) => a.id} />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
};

/* ── Food Diary ──────────────────────────────────────────────────────────── */

const DiarySection: React.FC = () => {
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const ds = useDebounced(search);
  const { items, total, loading, error, page, setPage, refresh } = useAdminList<
    AdminDiaryEntry,
    AdminPaged<AdminDiaryEntry>
  >(`diary|${ds}|${from}|${to}`, (limit, offset) =>
    adminService.diary({ search: ds, dateFrom: from, dateTo: to, limit, offset })
  );

  const columns: Column<AdminDiaryEntry>[] = [
    { key: 'user', header: 'User', render: (e) => <UserCell name={e.display_name} email={e.email} /> },
    { key: 'date', header: 'Date', render: (e) => formatDate(e.date) },
    { key: 'meal', header: 'Meal', render: (e) => <Badge tone="emerald">{e.category}</Badge> },
    { key: 'food', header: 'Food', render: (e) => e.food_name },
    { key: 'portion', header: 'Portion', render: (e) => e.portion_size || '—' },
    {
      key: 'cal',
      header: 'Calories',
      className: 'tabular-nums',
      render: (e) => (e.calories != null ? `${Math.round(e.calories)} kcal` : '—'),
    },
    { key: 'logged', header: 'Logged', render: (e) => formatDateTime(e.logged_at) },
  ];

  return (
    <div>
      <SectionHeading
        icon={<UtensilsCrossed size={20} />}
        title="Food Diary"
        description="All diary entries logged by users, with meal category and macros."
      />
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search by user or food…" />
        <DateField ariaLabel="From date" value={from} onChange={setFrom} />
        <DateField ariaLabel="To date" value={to} onChange={setTo} />
      </FilterBar>
      <Card title="Diary Entries" description={`${formatNumber(total)} total`}>
        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <DataTable columns={columns} rows={items} loading={loading} rowKey={(e) => e.id} />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
};

/* ── Water Logs ──────────────────────────────────────────────────────────── */

const WaterSection: React.FC = () => {
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const ds = useDebounced(search);
  const { items, total, extra, loading, error, page, setPage, refresh } = useAdminList<
    AdminWaterLog,
    AdminWaterResult
  >(`water|${ds}|${from}|${to}`, (limit, offset) =>
    adminService.water({ search: ds, dateFrom: from, dateTo: to, limit, offset })
  );

  const summary = extra.summary;

  const columns: Column<AdminWaterLog>[] = [
    { key: 'user', header: 'User', render: (w) => <UserCell name={w.display_name} email={w.email} /> },
    { key: 'date', header: 'Date', render: (w) => formatDate(w.date) },
    {
      key: 'amount',
      header: 'Amount',
      className: 'tabular-nums',
      render: (w) => `${formatNumber(w.amount_ml)} ml`,
    },
    { key: 'logged', header: 'Logged', render: (w) => formatDateTime(w.logged_at) },
  ];

  return (
    <div>
      <SectionHeading
        icon={<Droplets size={20} />}
        title="Water Logs"
        description="Every hydration entry recorded by users."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4">
        <StatCard
          label="Total Water"
          value={`${formatNumber(summary?.total_ml ?? 0)} ml`}
          icon={<Droplets size={19} />}
          hint={`${formatNumber(summary?.entries ?? 0)} entries logged`}
          trend={false}
          accent="sky"
        />
        <StatCard
          label="Entries"
          value={formatNumber(summary?.entries ?? 0)}
          icon={<Activity size={19} />}
          hint="Matching current filters"
          trend={false}
          accent="emerald"
        />
        <StatCard
          label="Distinct Days"
          value={formatNumber(summary?.distinct_days ?? 0)}
          icon={<CalendarDays size={19} />}
          hint="Days with hydration activity"
          trend={false}
          accent="violet"
        />
      </div>
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search by user…" />
        <DateField ariaLabel="From date" value={from} onChange={setFrom} />
        <DateField ariaLabel="To date" value={to} onChange={setTo} />
      </FilterBar>
      <Card title="Water Entries" description={`${formatNumber(total)} total`}>
        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <DataTable columns={columns} rows={items} loading={loading} rowKey={(w) => w.id} />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
};

/* ── Weight Tracking ─────────────────────────────────────────────────────── */

const WeightSection: React.FC = () => {
  const [search, setSearch] = useState('');
  const ds = useDebounced(search);
  const { items, total, extra, loading, error, page, setPage, refresh } = useAdminList<
    AdminWeightEntry,
    AdminWeightResult
  >(`weight|${ds}`, (limit, offset) => adminService.weight({ search: ds, limit, offset }));

  const trend = (extra.trend ?? []).map((t) => ({
    label: formatShortDate(t.date),
    avg: t.avg_weight,
  }));

  const columns: Column<AdminWeightEntry>[] = [
    { key: 'user', header: 'User', render: (w) => <UserCell name={w.display_name} email={w.email} /> },
    { key: 'date', header: 'Date', render: (w) => formatDate(w.date) },
    {
      key: 'weight',
      header: 'Weight',
      className: 'tabular-nums',
      render: (w) => `${w.weight_kg} kg`,
    },
    { key: 'notes', header: 'Notes', render: (w) => w.notes || '—' },
  ];

  return (
    <div>
      <SectionHeading
        icon={<TrendingDown size={20} />}
        title="Weight Tracking"
        description="Logged weight entries and the platform-wide average trend."
      />

      <Card
        title="Average Weight Trend"
        description="Across all users"
        className="mb-4"
        action={<RangePill label="All entries" />}
      >
        {trend.length === 0 ? (
          <EmptyState title="No weight data yet" />
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="admWeightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF3EE" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={['dataMin - 1', 'dataMax + 1']}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(val: any) => [`${val} kg`, 'Avg weight']}
                />
                <Area
                  type="monotone"
                  dataKey="avg"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#admWeightGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search by user…" />
      </FilterBar>
      <Card title="Weight Entries" description={`${formatNumber(total)} total`}>
        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <DataTable columns={columns} rows={items} loading={loading} rowKey={(w) => w.id} />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
};

/* ── Scan Usage ──────────────────────────────────────────────────────────── */

const ScansSection: React.FC = () => {
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const ds = useDebounced(search);
  const { items, total, extra, loading, error, page, setPage, refresh } = useAdminList<
    AdminScanUsage,
    AdminScanResult
  >(`scans|${ds}|${from}|${to}`, (limit, offset) =>
    adminService.scanUsage({ search: ds, dateFrom: from, dateTo: to, limit, offset })
  );

  const summary = extra.summary;

  const columns: Column<AdminScanUsage>[] = [
    { key: 'user', header: 'User', render: (s) => <UserCell name={s.display_name} email={s.email} /> },
    { key: 'date', header: 'Date', render: (s) => formatDate(s.usage_date) },
    {
      key: 'used',
      header: 'Scans Used',
      className: 'tabular-nums whitespace-nowrap',
      render: (s) => (
        <span>
          <span className="font-bold text-neutral-900">{s.scans_used}</span>
          <span className="text-neutral-400"> / {s.daily_limit}</span>
        </span>
      ),
    },
    {
      key: 'plan',
      header: 'Plan',
      render: (s) => <Badge tone={s.is_pro ? 'emerald' : 'neutral'}>{s.is_pro ? 'Pro' : 'Free'}</Badge>,
    },
  ];

  return (
    <div>
      <SectionHeading
        icon={<Gauge size={20} />}
        title="Scan Usage"
        description="Daily scan consumption against each user's plan limit."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4">
        <StatCard
          label="Total Scans"
          value={formatNumber(summary?.total_scans ?? 0)}
          icon={<ScanLine size={19} />}
          hint="Matching current filters"
          trend={false}
          accent="emerald"
        />
        <StatCard
          label="Active Days"
          value={formatNumber(summary?.active_days ?? 0)}
          icon={<CalendarDays size={19} />}
          hint="Days with at least one scan"
          trend={false}
          accent="amber"
        />
        <StatCard
          label="Distinct Users"
          value={formatNumber(summary?.distinct_users ?? 0)}
          icon={<Users size={19} />}
          hint="Unique accounts scanning"
          trend={false}
          accent="sky"
        />
      </div>
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search by user…" />
        <DateField ariaLabel="From date" value={from} onChange={setFrom} />
        <DateField ariaLabel="To date" value={to} onChange={setTo} />
      </FilterBar>
      <Card title="Scan Usage" description={`${formatNumber(total)} records`}>
        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <DataTable columns={columns} rows={items} loading={loading} rowKey={(s) => s.id} />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
};

/* ── Payments ────────────────────────────────────────────────────────────── */

const PaymentsSection: React.FC = () => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const ds = useDebounced(search);
  const { items, total, extra, loading, error, page, setPage, refresh } = useAdminList<
    AdminPayment,
    AdminPaymentsResult
  >(`payments|${ds}|${status}`, (limit, offset) =>
    adminService.payments({ search: ds, status, limit, offset })
  );

  const stats = extra.stats;

  const columns: Column<AdminPayment>[] = [
    {
      key: 'order',
      header: 'Order',
      render: (p) => <span className="font-mono text-[11px] text-neutral-600">{p.order_id}</span>,
    },
    { key: 'user', header: 'User', render: (p) => <UserCell name={p.display_name} email={p.email} /> },
    {
      key: 'amount',
      header: 'Amount',
      className: 'tabular-nums',
      render: (p) => formatCurrency(p.amount),
    },
    { key: 'status', header: 'Status', render: (p) => <StatusPill status={p.status} /> },
    { key: 'utr', header: 'UTR', render: (p) => p.utr || '—' },
    { key: 'created', header: 'Created', render: (p) => formatDateTime(p.created_at) },
  ];

  return (
    <div>
      <SectionHeading
        icon={<CreditCard size={20} />}
        title="Payments"
        description="Read-only view of PayZapi orders. No payment data is modified here."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
        <StatCard
          label="Total Orders"
          value={formatNumber(stats?.total ?? 0)}
          icon={<CreditCard size={19} />}
          hint="All-time orders"
          trend={false}
          accent="neutral"
        />
        <StatCard
          label="Paid"
          value={formatNumber(stats?.paid ?? 0)}
          icon={<ShieldCheck size={19} />}
          hint="Successfully settled"
          trend={false}
          accent="emerald"
        />
        <StatCard
          label="Pending"
          value={formatNumber(stats?.pending ?? 0)}
          icon={<Activity size={19} />}
          hint="Awaiting confirmation"
          trend={false}
          accent="amber"
        />
        <StatCard
          label="Collected"
          value={formatCurrency(stats?.paid_amount ?? 0)}
          icon={<IndianRupee size={19} />}
          hint="Total paid amount"
          trend={false}
          accent="emerald"
        />
      </div>
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search order id, email or UTR…" />
        <SelectField
          ariaLabel="Filter by status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'paid', label: 'Paid' },
            { value: 'pending', label: 'Pending' },
            { value: 'failed', label: 'Failed' },
            { value: 'expired', label: 'Expired' },
          ]}
        />
      </FilterBar>
      <Card title="Payment Orders" description={`${formatNumber(total)} orders`}>
        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <DataTable columns={columns} rows={items} loading={loading} rowKey={(p) => p.id} />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
};

/* ── Account Deletion Requests ───────────────────────────────────────────── */

const DeletionsSection: React.FC = () => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<AdminDeletionRequest | null>(null);
  const ds = useDebounced(search);
  const { items, total, loading, error, page, setPage, refresh } = useAdminList<
    AdminDeletionRequest,
    AdminPaged<AdminDeletionRequest>
  >(`deletions|${ds}|${status}`, (limit, offset) =>
    adminService.deletionRequests({ search: ds, status, limit, offset })
  );

  const columns: Column<AdminDeletionRequest>[] = [
    { key: 'user', header: 'User', render: (d) => <UserCell name={d.full_name} email={d.email} /> },
    {
      key: 'reason',
      header: 'Reason',
      render: (d) => <span className="line-clamp-2 max-w-[220px] block">{d.reason || '—'}</span>,
    },
    { key: 'status', header: 'Status', render: (d) => <StatusPill status={d.status} /> },
    { key: 'requested', header: 'Requested', render: (d) => formatDateTime(d.requested_at) },
    {
      key: 'notified',
      header: 'Notification',
      render: (d) =>
        d.notification_error ? (
          <Badge tone="rose">Failed</Badge>
        ) : d.notified_at ? (
          <Badge tone="emerald">Sent</Badge>
        ) : (
          <Badge tone="amber">Pending</Badge>
        ),
    },
  ];

  return (
    <div>
      <SectionHeading
        icon={<UserMinus size={20} />}
        title="Account Deletion Requests"
        description="Manual review queue. Requests are never auto-processed."
      />
      <FilterBar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or email…" />
        <SelectField
          ariaLabel="Filter by status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'pending', label: 'Pending' },
            { value: 'reviewed', label: 'Reviewed' },
            { value: 'deleted', label: 'Deleted' },
            { value: 'rejected', label: 'Rejected' },
          ]}
        />
      </FilterBar>
      <Card title="Requests" description={`${formatNumber(total)} total`}>
        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={items}
              loading={loading}
              rowKey={(d) => d.id}
              onRowClick={setSelected}
            />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Deletion request">
        {selected && (
          <div>
            <DetailRow label="Name">{selected.full_name || '—'}</DetailRow>
            <DetailRow label="Email">{selected.email}</DetailRow>
            <DetailRow label="Status">
              <StatusPill status={selected.status} />
            </DetailRow>
            <DetailRow label="Requested">{formatDateTime(selected.requested_at)}</DetailRow>
            <DetailRow label="Reason">{selected.reason || '—'}</DetailRow>
            <DetailRow label="Feedback">{selected.feedback || '—'}</DetailRow>
            <DetailRow label="Notified">
              {selected.notified_at ? formatDateTime(selected.notified_at) : 'Not yet'}
            </DetailRow>
            {selected.notification_error && (
              <DetailRow label="Notify error">{selected.notification_error}</DetailRow>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

/* ── Settings ────────────────────────────────────────────────────────────── */

const SettingsSection: React.FC<{ email: string | null }> = ({ email }) => (
  <div>
    <SectionHeading
      icon={<SettingsIcon size={20} />}
      title="Settings"
      description="Administrator identity and access information."
    />
    <Card title="Administrator" description="Read-only">
      <DetailRow label="Admin email">{email || '—'}</DetailRow>
      <DetailRow label="Role">
        <Badge tone="emerald">Super Admin</Badge>
      </DetailRow>
      <DetailRow label="Authorization">
        Server-verified on every request via database RPC
      </DetailRow>
      <DetailRow label="Service Role Key">Never exposed to the browser</DetailRow>
    </Card>
    <div className="mt-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-start gap-2.5">
      <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
      <p className="text-[11px] text-emerald-900/80 leading-relaxed">
        Account administration is intentionally limited to a single, database-verified
        identity. There is no public admin signup, no role field, and no way to grant
        admin access from the client.
      </p>
    </div>
  </div>
);

/* ── Navigation ──────────────────────────────────────────────────────────── */

const NAV_GROUPS: {
  group: string;
  items: { key: SectionKey; label: string; icon: React.ReactNode }[];
}[] = [
  {
    group: 'Main',
    items: [
      { key: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} /> },
      { key: 'users', label: 'Users', icon: <Users size={16} /> },
    ],
  },
  {
    group: 'Activity',
    items: [
      { key: 'analyses', label: 'Food Analyses', icon: <ScanLine size={16} /> },
      { key: 'diary', label: 'Food Diary', icon: <UtensilsCrossed size={16} /> },
      { key: 'water', label: 'Water Logs', icon: <Droplets size={16} /> },
      { key: 'weight', label: 'Weight Tracking', icon: <TrendingDown size={16} /> },
      { key: 'scans', label: 'Scan Usage', icon: <Gauge size={16} /> },
    ],
  },
  {
    group: 'Commerce',
    items: [{ key: 'payments', label: 'Payments', icon: <CreditCard size={16} /> }],
  },
  {
    group: 'Requests',
    items: [{ key: 'deletions', label: 'Deletion Requests', icon: <UserMinus size={16} /> }],
  },
  {
    group: 'System',
    items: [{ key: 'settings', label: 'Settings', icon: <SettingsIcon size={16} /> }],
  },
];

const NavList: React.FC<{
  active: SectionKey;
  onSelect: (k: SectionKey) => void;
  onBack: () => void;
}> = ({ active, onSelect, onBack }) => (
  <div className="flex-1 overflow-y-auto">
    {NAV_GROUPS.map((g) => (
      <div key={g.group} className="mb-5">
        <p className="px-3 mb-1.5 text-[10px] font-bold text-[#5B7568] uppercase tracking-wider">
          {g.group}
        </p>
        <div className="space-y-0.5">
          {g.items.map((item) => {
            const isActive = active === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelect(item.key)}
                className={`relative w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-[#9DB4A8] hover:text-white hover:bg-white/5'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-emerald-400" />
                )}
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    ))}
    <div className="pt-3 mt-1 border-t border-white/5">
      <button
        type="button"
        onClick={onBack}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#9DB4A8] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
      >
        <ArrowLeft size={16} />
        <span>Back to NutriLens</span>
      </button>
    </div>
  </div>
);

const AdminBrand: React.FC = () => (
  <div className="flex items-center gap-2.5 px-2 pb-5 mb-4 border-b border-white/5">
    <span className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
      <img src={NUTRILENS_LOGO} alt="NutriLens" className="w-8 h-8 object-contain" />
    </span>
    <div className="min-w-0">
      <div className="text-sm font-black tracking-tight text-white leading-tight">NutriLens</div>
      <div className="text-[10px] font-medium text-emerald-400/80">Scan • Track • Thrive</div>
    </div>
  </div>
);

const AdminProfileCard: React.FC<{ email: string | null }> = ({ email }) => (
  <div className="pt-4 mt-2 border-t border-white/5">
    <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 text-center">
      <img
        src={NUTRILENS_LOGO}
        alt="NutriLens"
        className="w-9 h-9 mx-auto object-contain"
      />
      <div className="mt-2 text-xs font-bold text-white">NutriLens Admin</div>
      <span className="mt-1.5 inline-block text-[9px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full">
        Super Admin
      </span>
      <div className="text-[10px] text-[#7E9689] mt-1.5 truncate">{email}</div>
    </div>
  </div>
);

/* ── Access denied ───────────────────────────────────────────────────────── */

const AccessDenied: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center px-4">
    <div className="bg-white rounded-3xl p-8 border border-[#E6EDE8] shadow-[0_1px_2px_rgba(16,40,26,0.05)] max-w-md w-full text-center">
      <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
        <ShieldAlert size={26} />
      </div>
      <h1 className="text-lg font-black tracking-tight text-neutral-900">Access Denied</h1>
      <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed">
        This area is restricted to the NutriLens administrator. If you believe this is a
        mistake, please contact support.
      </p>
      <button
        type="button"
        onClick={onBack}
        className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
      >
        <ArrowLeft size={14} />
        Back to NutriLens
      </button>
    </div>
  </div>
);

/* ── Page shell ──────────────────────────────────────────────────────────── */

const AdminDashboardPage: React.FC = () => {
  const { setCurrentRoute } = useApp();
  const [access, setAccess] = useState<'loading' | 'admin' | 'denied'>('loading');
  const [email, setEmail] = useState<string | null>(null);
  const [section, setSection] = useState<SectionKey>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [updatedAt, setUpdatedAt] = useState('');

  // Server-verified gate. A signed-in non-admin can never pass this check.
  useEffect(() => {
    let active = true;
    adminService
      .checkAdmin()
      .then((identity) => {
        if (!active) return;
        setEmail(identity.email);
        setAccess(identity.is_admin ? 'admin' : 'denied');
      })
      .catch(() => {
        if (active) setAccess('denied');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setUpdatedAt(new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }));
  }, []);

  const back = () => setCurrentRoute('dashboard');

  const handleSelect = (k: SectionKey) => {
    setSection(k);
    setDrawerOpen(false);
  };

  const content = useMemo(() => {
    switch (section) {
      case 'overview':
        return <OverviewSection onNavigate={handleSelect} />;
      case 'users':
        return <UsersSection />;
      case 'analyses':
        return <AnalysesSection />;
      case 'diary':
        return <DiarySection />;
      case 'water':
        return <WaterSection />;
      case 'weight':
        return <WeightSection />;
      case 'scans':
        return <ScansSection />;
      case 'payments':
        return <PaymentsSection />;
      case 'deletions':
        return <DeletionsSection />;
      case 'settings':
        return <SettingsSection email={email} />;
      default:
        return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, email]);

  if (access === 'loading')
    return (
      <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-neutral-400">
          <Loader2 size={22} className="animate-spin text-emerald-500" />
          <span className="text-xs font-medium">Verifying access…</span>
        </div>
      </div>
    );

  if (access === 'denied') return <AccessDenied onBack={back} />;

  return (
    <div className="min-h-screen bg-[#F4F7F5] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#0B1F16] border-r border-black/20 h-screen sticky top-0 shrink-0 p-5">
        <AdminBrand />
        <NavList active={section} onSelect={handleSelect} onBack={back} />
        <AdminProfileCard email={email} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 flex flex-col w-72 max-w-[80%] bg-[#0B1F16] h-full p-5">
            <div className="flex items-start justify-between">
              <AdminBrand />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="p-1.5 text-[#9DB4A8] hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <NavList active={section} onSelect={handleSelect} onBack={back} />
            <AdminProfileCard email={email} />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E6EDE8]">
          <div className="flex items-center gap-3 px-4 sm:px-6 py-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-1 text-neutral-600 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              <Menu size={18} />
            </button>
            <div className="lg:hidden flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                <ShieldCheck size={15} />
              </span>
              <span className="text-sm font-black tracking-tight text-neutral-900">Admin</span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Badge tone="emerald">Super Admin</Badge>
              <button
                type="button"
                onClick={back}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                <ArrowLeft size={14} />
                Back to NutriLens
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{content}</main>

        <footer className="px-4 sm:px-6 lg:px-8 py-3 border-t border-[#E6EDE8] bg-white">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] text-neutral-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-emerald-700">Live data</span>
              <span className="text-neutral-300">|</span>
              <span>Last updated {updatedAt || '—'}</span>
            </div>
            <div className="text-[11px] text-neutral-400">NutriLens v1.0.0</div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
