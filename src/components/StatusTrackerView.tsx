import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  Eye,
  Layers,
  Plus,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import {
  formatTimestamp,
  getRecordSubtitle,
  getRecordTitle,
  isRecordTerminal,
} from '../db/localWarrantyDb';
import type { DemoUser } from '../types/auth';
import {
  MODULE_CONFIGS,
  type ClaimRecord,
  type DeliveryChalanRecord,
  type LogsheetRecord,
  type ModuleKey,
  type PcrRecord,
  type StatusEvent,
  type WarrantyRecord,
  type WcrPartRecord,
} from '../types/warranty';
import { StatusLabel } from './StatusLabel';

interface StatusTrackerViewProps {
  pcrs: PcrRecord[];
  logsheets: LogsheetRecord[];
  claims: ClaimRecord[];
  wcrParts: WcrPartRecord[];
  deliveryChalans: DeliveryChalanRecord[];
  events: StatusEvent[];
  loading: boolean;
  currentUser: DemoUser;
  onNavigateModule: (moduleKey: ModuleKey) => void;
  onCreateInModule: (moduleKey: ModuleKey) => void;
  onViewRecord: (moduleKey: ModuleKey, record: WarrantyRecord) => void;
  onEditRecord: (moduleKey: ModuleKey, record: WarrantyRecord) => void;
  onReviewRecord: (
    moduleKey: ModuleKey,
    record: WarrantyRecord,
    decision: 'Approved' | 'Rejected',
  ) => void;
  onResetDemo: () => void;
}

interface UnifiedRow {
  moduleKey: ModuleKey;
  record: WarrantyRecord;
}

export function StatusTrackerView({
  pcrs,
  logsheets,
  claims,
  wcrParts,
  deliveryChalans,
  events,
  loading,
  currentUser,
  onNavigateModule,
  onCreateInModule,
  onViewRecord,
  onEditRecord,
  onReviewRecord,
  onResetDemo,
}: StatusTrackerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<'all' | ModuleKey>('all');

  const moduleBuckets: Record<ModuleKey, WarrantyRecord[]> = useMemo(
    () => ({
      pcr: pcrs,
      logsheet: logsheets,
      claim: claims,
      wcrPart: wcrParts,
      deliveryChalan: deliveryChalans,
    }),
    [pcrs, logsheets, claims, wcrParts, deliveryChalans],
  );

  const allRows: UnifiedRow[] = useMemo(() => {
    const combined: UnifiedRow[] = [
      ...pcrs.map((record) => ({ moduleKey: 'pcr' as const, record })),
      ...logsheets.map((record) => ({ moduleKey: 'logsheet' as const, record })),
      ...claims.map((record) => ({ moduleKey: 'claim' as const, record })),
      ...wcrParts.map((record) => ({ moduleKey: 'wcrPart' as const, record })),
      ...deliveryChalans.map((record) => ({ moduleKey: 'deliveryChalan' as const, record })),
    ];
    return combined.sort((a, b) => {
      const aMs = new Date(a.record.updatedAt).getTime();
      const bMs = new Date(b.record.updatedAt).getTime();
      return bMs - aMs;
    });
  }, [pcrs, logsheets, claims, wcrParts, deliveryChalans]);

  const kpis = useMemo(() => {
    let pendingOrTransit = 0;
    let approved = 0;
    let rejected = 0;
    for (const item of allRows) {
      if (item.record.status === 'Approved') approved += 1;
      else if (item.record.status === 'Rejected') rejected += 1;
      else pendingOrTransit += 1;
    }
    const decided = approved + rejected;
    const approvalRate = decided > 0 ? Math.round((approved / decided) * 100) : 0;
    const totalClaimAmount = claims.reduce((sum, c) => sum + (Number(c.claimAmount) || 0), 0);
    return {
      total: allRows.length,
      pendingOrTransit,
      approved,
      rejected,
      approvalRate,
      decided,
      totalClaimAmount,
    };
  }, [allRows, claims]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRows.filter(({ moduleKey, record }) => {
      if (moduleFilter !== 'all' && moduleKey !== moduleFilter) return false;
      if (!q) return true;
      const title = getRecordTitle(moduleKey, record);
      const sub = getRecordSubtitle(moduleKey, record);
      const text = `${record.recordNumber} ${MODULE_CONFIGS[moduleKey].label} ${title} ${sub} ${record.status} ${record.createdByName}`.toLowerCase();
      return text.includes(q);
    });
  }, [allRows, moduleFilter, searchQuery]);

  const stageOrder: ModuleKey[] = [
    'pcr',
    'logsheet',
    'claim',
    'wcrPart',
    'deliveryChalan',
  ];

  return (
    <div className="space-y-6">
      {/* Executive Banner */}
      <section className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-800">
            Signed in as {currentUser.name} · {currentUser.authoritySummary}
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            Warranty Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">{currentUser.restrictedNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetDemo}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-900 bg-white border border-emerald-200 rounded-lg hover:bg-emerald-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-700" />
            <span>Reset Demo Data</span>
          </button>

          {currentUser.canCreate && (
            <button
              type="button"
              onClick={() => onCreateInModule('pcr')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New PCR</span>
            </button>
          )}
        </div>
      </section>

      {/* 4-Column KPI Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Warranty Records</span>
            <Layers className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="mt-2.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {kpis.total}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            5 active sub-modules in local DB
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending & Dispatched</span>
            <Clock className="w-4 h-4 text-amber-700" />
          </div>
          <p className="mt-2.5 text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {kpis.pendingOrTransit}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Open queue awaiting approval
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Approved & Clearance Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p className="text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
              {kpis.approved}
            </p>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {kpis.decided > 0 ? `${kpis.approvalRate}% pass` : 'No reviews yet'}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${kpis.approvalRate}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Claim Exposure & Rejected</span>
            <DollarSign className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              ${kpis.totalClaimAmount.toLocaleString()}
            </p>
            <span className="text-xs font-mono tabular-nums text-red-700">
              {kpis.rejected} rejected
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Across {claims.length} warranty claim{claims.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Analytics Row: 5-Stage Lifecycle Pipeline + Status Distribution Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Sub-Module Lifecycle Pipeline
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tap any stage to open and manage its workflow
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stageOrder.map((key, idx) => {
              const cfg = MODULE_CONFIGS[key];
              const items = moduleBuckets[key];
              const pendingCount = items.filter(
                (r) => r.status === 'Pending' || r.status === 'Dispatched',
              ).length;
              const approvedCount = items.filter((r) => r.status === 'Approved').length;
              const rejectedCount = items.filter((r) => r.status === 'Rejected').length;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onNavigateModule(key)}
                  className="text-left p-4 border border-slate-200 rounded-lg hover:border-emerald-600/60 hover:bg-emerald-50/40 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      0{idx + 1}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-700 transition-colors" />
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{cfg.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                    {items.length}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-xs font-mono tabular-nums text-slate-500">
                    <span className="text-amber-700">{pendingCount} Open</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700">{approvedCount} OK</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-red-700">{rejectedCount} Rej</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Visual Status Breakdown Bar Chart */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Real-Time Status Distribution
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live approval progress by warranty stage
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="text-amber-700 font-medium">Open</span>
                <span className="text-emerald-700 font-medium">Approved</span>
                <span className="text-red-700 font-medium">Rejected</span>
              </div>
            </div>

            <div className="space-y-3.5">
              {stageOrder.map((key) => {
                const cfg = MODULE_CONFIGS[key];
                const items = moduleBuckets[key];
                const total = items.length;
                const openCount = items.filter(
                  (r) => r.status === 'Pending' || r.status === 'Dispatched',
                ).length;
                const approvedCount = items.filter((r) => r.status === 'Approved').length;
                const rejectedCount = items.filter((r) => r.status === 'Rejected').length;

                const openPct = total ? (openCount / total) * 100 : 0;
                const approvedPct = total ? (approvedCount / total) * 100 : 0;
                const rejectedPct = total ? (rejectedCount / total) * 100 : 0;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onNavigateModule(key)}
                    className="w-full text-left group cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-700 group-hover:text-emerald-700 transition-colors">
                        {cfg.label}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {total} total
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                      {approvedPct > 0 && (
                        <div
                          className="h-full bg-emerald-600"
                          style={{ width: `${approvedPct}%` }}
                        />
                      )}
                      {openPct > 0 && (
                        <div
                          className="h-full bg-amber-500"
                          style={{ width: `${openPct}%` }}
                        />
                      )}
                      {rejectedPct > 0 && (
                        <div
                          className="h-full bg-red-600"
                          style={{ width: `${rejectedPct}%` }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>IndexedDB live sync active</span>
            <span className="font-mono tabular-nums">{events.length} audit events</span>
          </div>
        </section>
      </div>

      {/* Main Split: Cross-Module Status Matrix (Left 8 cols) + Live Activity Feed (Right 4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search all modules by ID, customer, part, actor, or status..."
                aria-label="Global warranty search"
                className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-emerald-50/70 border border-emerald-200/70 rounded-lg overflow-x-auto">
              <button
                type="button"
                onClick={() => setModuleFilter('all')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  moduleFilter === 'all'
                    ? 'bg-white text-emerald-950 shadow-sm'
                    : 'text-emerald-900/70 hover:text-emerald-950'
                }`}
              >
                All
              </button>
              {stageOrder.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setModuleFilter(key)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    moduleFilter === key
                      ? 'bg-white text-emerald-950 shadow-sm'
                      : 'text-emerald-900/70 hover:text-emerald-950'
                  }`}
                >
                  {MODULE_CONFIGS[key].label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((r) => (
                <div key={r} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No warranty records found</p>
              <p className="mt-1 text-xs text-slate-500">
                Create a record as Rajkumar or Super Admin, or click Reset Demo Data.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="md:hidden divide-y divide-slate-200">
                {filteredRows.slice(0, 25).map(({ moduleKey, record }) => {
                  const terminal = isRecordTerminal(record.status);
                  const canMutate = !terminal || currentUser.canOverrideTerminal;
                  const canEdit = currentUser.canEdit && canMutate;
                  const canReview = currentUser.canApproveReject && canMutate;

                  return (
                    <div key={`${moduleKey}_${record.id}`} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">
                              {MODULE_CONFIGS[moduleKey].label}
                            </span>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() => onViewRecord(moduleKey, record)}
                              className="font-mono font-semibold text-emerald-700 hover:underline cursor-pointer"
                            >
                              {record.recordNumber}
                            </button>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
                            {getRecordTitle(moduleKey, record)}
                          </p>
                        </div>
                        <StatusLabel status={record.status} />
                      </div>

                      <p className="text-xs text-slate-600 truncate">
                        {getRecordSubtitle(moduleKey, record)}
                      </p>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>By {record.createdByName}</span>
                        <span className="font-mono tabular-nums">
                          {formatTimestamp(record.updatedAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onViewRecord(moduleKey, record)}
                          className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEditRecord(moduleKey, record)}
                            className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        )}
                        {canReview && (
                          <>
                            <button
                              type="button"
                              onClick={() => onReviewRecord(moduleKey, record, 'Approved')}
                              className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onReviewRecord(moduleKey, record, 'Rejected')}
                              className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-emerald-50/50 text-xs font-medium text-slate-600">
                      <th className="py-3 px-4 whitespace-nowrap">Module</th>
                      <th className="py-3 px-4 whitespace-nowrap">Record #</th>
                      <th className="py-3 px-4 whitespace-nowrap">Entity / Subject</th>
                      <th className="py-3 px-4 whitespace-nowrap">Status</th>
                      <th className="py-3 px-4 whitespace-nowrap">Updated</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredRows.slice(0, 25).map(({ moduleKey, record }) => {
                      const terminal = isRecordTerminal(record.status);
                      const canMutate = !terminal || currentUser.canOverrideTerminal;
                      const canEdit = currentUser.canEdit && canMutate;
                      const canReview = currentUser.canApproveReject && canMutate;

                      return (
                        <tr
                          key={`${moduleKey}_${record.id}`}
                          className="hover:bg-emerald-50/30 transition-colors"
                        >
                          <td className="py-2.5 px-4 text-xs font-medium text-slate-600 whitespace-nowrap">
                            {MODULE_CONFIGS[moduleKey].label}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                            <button
                              type="button"
                              onClick={() => onViewRecord(moduleKey, record)}
                              className="hover:text-emerald-700 hover:underline cursor-pointer"
                            >
                              {record.recordNumber}
                            </button>
                          </td>
                          <td className="py-2.5 px-4 max-w-[220px]">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {getRecordTitle(moduleKey, record)}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {getRecordSubtitle(moduleKey, record)}
                            </p>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <StatusLabel status={record.status} />
                          </td>
                          <td className="py-2.5 px-4 text-xs text-slate-500 font-mono whitespace-nowrap tabular-nums">
                            {formatTimestamp(record.updatedAt)}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => onViewRecord(moduleKey, record)}
                                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                                title="View"
                                aria-label={`View ${record.recordNumber}`}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => onEditRecord(moduleKey, record)}
                                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                                  title="Edit"
                                  aria-label={`Edit ${record.recordNumber}`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canReview && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onReviewRecord(moduleKey, record, 'Approved')}
                                    className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md cursor-pointer"
                                    title="Approve"
                                    aria-label={`Approve ${record.recordNumber}`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onReviewRecord(moduleKey, record, 'Rejected')}
                                    className="p-1.5 text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                                    title="Reject"
                                    aria-label={`Reject ${record.recordNumber}`}
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Live Status Audit Stream */}
        <section className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 bg-emerald-50/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-700" />
              <h2 className="text-sm font-semibold text-slate-900">Real-Time Status Feed</h2>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {events.length} events
            </span>
          </div>

          {events.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Status transitions will stream here in real time as records are created, edited,
              dispatched, approved, or rejected.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {events.map((ev) => (
                <li key={ev.id} className="px-4 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-slate-900">
                      {ev.recordNumber}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {formatTimestamp(ev.createdAt)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-slate-600">
                    <span className="font-medium text-slate-800">{ev.moduleType}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {ev.fromStatus} → {ev.toStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{ev.summary}</p>
                  {ev.remarks && (
                    <p className="mt-1 text-slate-500">Remarks: {ev.remarks}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
