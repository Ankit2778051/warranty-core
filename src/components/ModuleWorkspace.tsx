import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Lock,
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
  type AnyStatus,
  type ClaimRecord,
  type DeliveryChalanRecord,
  type LogsheetRecord,
  type ModuleKey,
  type PcrRecord,
  type WarrantyRecord,
  type WcrPartRecord,
} from '../types/warranty';
import { StatusLabel } from './StatusLabel';

interface ModuleWorkspaceProps {
  moduleKey: ModuleKey;
  records: WarrantyRecord[];
  loading: boolean;
  currentUser: DemoUser;
  onCreate: () => void;
  onView: (record: WarrantyRecord) => void;
  onEdit: (record: WarrantyRecord) => void;
  onReview: (record: WarrantyRecord, decision: 'Approved' | 'Rejected') => void;
  onResetDemo: () => void;
}

export function ModuleWorkspace({
  moduleKey,
  records,
  loading,
  currentUser,
  onCreate,
  onView,
  onEdit,
  onReview,
  onResetDemo,
}: ModuleWorkspaceProps) {
  const config = MODULE_CONFIGS[moduleKey];
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AnyStatus>('All');

  const statusTabs: Array<'All' | AnyStatus> =
    moduleKey === 'deliveryChalan'
      ? ['All', 'Pending', 'Dispatched', 'Approved', 'Rejected']
      : ['All', 'Pending', 'Approved', 'Rejected'];

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      All: records.length,
      Pending: 0,
      Dispatched: 0,
      Approved: 0,
      Rejected: 0,
    };
    for (const r of records) {
      map[r.status] = (map[r.status] || 0) + 1;
    }
    return map;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== 'All' && rec.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = buildSearchHaystack(moduleKey, rec).toLowerCase();
      return haystack.includes(q);
    });
  }, [records, statusFilter, searchQuery, moduleKey]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {config.fullTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{config.description}</p>
        </div>

        {currentUser.canCreate ? (
          <button
            type="button"
            onClick={onCreate}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New {config.label}</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg whitespace-nowrap shrink-0">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {currentUser.name} · {currentUser.authoritySummary}
            </span>
          </div>
        )}
      </div>

      {/* Search & Segmented Status Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${config.label} by ID, name, serial, or reference...`}
            aria-label={`Search ${config.label}`}
            className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-emerald-50/70 border border-emerald-200/70 rounded-lg overflow-x-auto">
          {statusTabs.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-emerald-950 shadow-sm'
                    : 'text-emerald-900/70 hover:text-emerald-950'
                }`}
              >
                {tab}{' '}
                <span className="font-mono tabular-nums text-slate-400 ml-1">
                  {counts[tab] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Data View: Desktop Table + Responsive Mobile Cards */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-8 sm:p-12 text-center max-w-md mx-auto">
            <h2 className="text-base font-semibold text-slate-900">
              {records.length === 0
                ? `No ${config.label} records yet`
                : `No matching ${config.label} records`}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {records.length === 0
                ? currentUser.canCreate
                  ? `Create your first ${config.label} entry or restore sample records.`
                  : 'Log in as Rajkumar or Super Admin to create records.'
                : 'Try adjusting your search keywords or switching the status filter.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {currentUser.canCreate && (
                <button
                  type="button"
                  onClick={onCreate}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create {config.label}</span>
                </button>
              )}
              {records.length === 0 && (
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-emerald-700" />
                  <span>Restore Sample Data</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Mobile & Small Tablet Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredRecords.map((rec) => {
                const terminal = isRecordTerminal(rec.status);
                const canMutate = !terminal || currentUser.canOverrideTerminal;
                const canEdit = currentUser.canEdit && canMutate;
                const canReview = currentUser.canApproveReject && canMutate;

                return (
                  <div key={rec.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onView(rec)}
                          className="font-mono text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                        >
                          {rec.recordNumber}
                        </button>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
                          {getRecordTitle(moduleKey, rec)}
                        </p>
                      </div>
                      <StatusLabel status={rec.status} />
                    </div>

                    <p className="text-xs text-slate-600">{getRecordSubtitle(moduleKey, rec)}</p>

                    <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                      <span>{getMetricColumnValue(moduleKey, rec)}</span>
                      <span>{formatTimestamp(rec.updatedAt)}</span>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onView(rec)}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(rec)}
                          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}

                      {canReview && (
                        <>
                          <button
                            type="button"
                            onClick={() => onReview(rec, 'Approved')}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onReview(rec, 'Rejected')}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 cursor-pointer"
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

            {/* Desktop High-Density Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-emerald-50/50 text-xs font-medium text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">Record #</th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      {getPrimaryColumnHeader(moduleKey)}
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Specification / Reference</th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      {moduleKey === 'claim'
                        ? 'Amount'
                        : moduleKey === 'wcrPart' || moduleKey === 'deliveryChalan'
                          ? 'Qty'
                          : 'Created By'}
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 whitespace-nowrap">Updated</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredRecords.map((rec) => {
                    const terminal = isRecordTerminal(rec.status);
                    const canMutate = !terminal || currentUser.canOverrideTerminal;
                    const canEdit = currentUser.canEdit && canMutate;
                    const canReview = currentUser.canApproveReject && canMutate;

                    return (
                      <tr key={rec.id} className="hover:bg-emerald-50/30 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                          <button
                            type="button"
                            onClick={() => onView(rec)}
                            className="hover:text-emerald-700 hover:underline cursor-pointer"
                          >
                            {rec.recordNumber}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-slate-900 font-medium max-w-[210px] truncate">
                          {getRecordTitle(moduleKey, rec)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-[260px] truncate">
                          {getRecordSubtitle(moduleKey, rec)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap font-mono tabular-nums">
                          {getMetricColumnValue(moduleKey, rec)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusLabel status={rec.status} />
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 font-mono whitespace-nowrap tabular-nums">
                          {formatTimestamp(rec.updatedAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onView(rec)}
                              title="View details"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>

                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => onEdit(rec)}
                                title="Edit record"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                            )}

                            {canReview && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onReview(rec, 'Approved')}
                                  title="Approve"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onReview(rec, 'Rejected')}
                                  title="Reject"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Reject</span>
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
      </div>
    </div>
  );
}

function getPrimaryColumnHeader(moduleKey: ModuleKey): string {
  switch (moduleKey) {
    case 'pcr':
      return 'Customer';
    case 'logsheet':
      return 'Technician';
    case 'claim':
      return 'Claimant';
    case 'wcrPart':
      return 'Part Name';
    case 'deliveryChalan':
      return 'Recipient';
  }
}

function getMetricColumnValue(moduleKey: ModuleKey, rec: WarrantyRecord): string {
  if (moduleKey === 'claim') {
    return `$${(rec as ClaimRecord).claimAmount.toLocaleString()}`;
  }
  if (moduleKey === 'wcrPart') {
    return String((rec as WcrPartRecord).quantity);
  }
  if (moduleKey === 'deliveryChalan') {
    return String((rec as DeliveryChalanRecord).quantity);
  }
  return rec.createdByName;
}

function buildSearchHaystack(moduleKey: ModuleKey, rec: WarrantyRecord): string {
  const base = `${rec.recordNumber} ${rec.status} ${rec.createdByName} ${rec.remarks || ''}`;
  switch (moduleKey) {
    case 'pcr': {
      const r = rec as PcrRecord;
      return `${base} ${r.customerName} ${r.productModel} ${r.serialNumber} ${r.issueSummary} ${r.severity}`;
    }
    case 'logsheet': {
      const r = rec as LogsheetRecord;
      return `${base} ${r.technicianName} ${r.equipmentSerial} ${r.pcrRef || ''} ${r.inspectionNotes}`;
    }
    case 'claim': {
      const r = rec as ClaimRecord;
      return `${base} ${r.claimantName} ${r.productModel} ${r.serialNumber} ${r.faultCode} ${r.pcrRef || ''} ${r.logsheetRef || ''}`;
    }
    case 'wcrPart': {
      const r = rec as WcrPartRecord;
      return `${base} ${r.partCode} ${r.partName} ${r.condition} ${r.warehouseLocation} ${r.claimRef || ''}`;
    }
    case 'deliveryChalan': {
      const r = rec as DeliveryChalanRecord;
      return `${base} ${r.recipientName} ${r.destinationCity} ${r.carrierName} ${r.trackingNumber} ${r.partSummary} ${r.wcrPartRef || ''}`;
    }
  }
}
