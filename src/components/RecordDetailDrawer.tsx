import { CheckCircle2, Edit3, Shield, X, XCircle } from 'lucide-react';
import { formatTimestamp, isRecordTerminal } from '../db/localWarrantyDb';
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

interface RecordDetailDrawerProps {
  isOpen: boolean;
  moduleKey: ModuleKey;
  record: WarrantyRecord | null;
  events: StatusEvent[];
  currentUser: DemoUser;
  onClose: () => void;
  onEdit: (record: WarrantyRecord) => void;
  onReview: (record: WarrantyRecord, decision: 'Approved' | 'Rejected') => void;
}

export function RecordDetailDrawer({
  isOpen,
  moduleKey,
  record,
  events,
  currentUser,
  onClose,
  onEdit,
  onReview,
}: RecordDetailDrawerProps) {
  if (!isOpen || !record) return null;

  const config = MODULE_CONFIGS[moduleKey];
  const terminal = isRecordTerminal(record.status);
  const canMutateLifecycle = !terminal || currentUser.canOverrideTerminal;
  const canEdit = currentUser.canEdit && canMutateLifecycle;
  const canReview = currentUser.canApproveReject && canMutateLifecycle;

  const recordEvents = events.filter(
    (e) => e.targetId === record.id || e.recordNumber === record.recordNumber,
  );

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${config.label} details`}
        className="w-full max-w-lg bg-white h-full border-l border-slate-200 flex flex-col"
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 bg-emerald-50/40">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-mono text-base font-semibold text-slate-900">
                {record.recordNumber}
              </span>
              <StatusLabel status={record.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {config.fullTitle} · Created by {record.createdByName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          <section>
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide mb-3">
              Record Details
            </h3>
            <dl className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {moduleKey === 'pcr' && (() => {
                const r = record as PcrRecord;
                return (
                  <>
                    <DetailRow label="Customer" value={r.customerName} />
                    <DetailRow label="Product Model" value={r.productModel} />
                    <DetailRow label="Serial Number" value={r.serialNumber} mono />
                    <DetailRow label="Severity" value={r.severity} />
                    <DetailRow label="Issue Summary" value={r.issueSummary} />
                  </>
                );
              })()}

              {moduleKey === 'logsheet' && (() => {
                const r = record as LogsheetRecord;
                return (
                  <>
                    <DetailRow label="Technician" value={r.technicianName} />
                    <DetailRow label="Equipment Serial" value={r.equipmentSerial} mono />
                    <DetailRow label="Linked PCR" value={r.pcrRef || 'None'} mono />
                    <DetailRow label="Hours Logged" value={`${r.hoursLogged} hrs`} mono />
                    <DetailRow label="Inspection Notes" value={r.inspectionNotes} />
                  </>
                );
              })()}

              {moduleKey === 'claim' && (() => {
                const r = record as ClaimRecord;
                return (
                  <>
                    <DetailRow label="Claimant" value={r.claimantName} />
                    <DetailRow label="Product Model" value={r.productModel} />
                    <DetailRow label="Serial Number" value={r.serialNumber} mono />
                    <DetailRow label="Fault Code" value={r.faultCode} mono />
                    <DetailRow label="Claim Amount" value={`$${r.claimAmount.toLocaleString()}`} mono />
                    <DetailRow label="Linked PCR" value={r.pcrRef || 'None'} mono />
                    <DetailRow label="Linked Logsheet" value={r.logsheetRef || 'None'} mono />
                  </>
                );
              })()}

              {moduleKey === 'wcrPart' && (() => {
                const r = record as WcrPartRecord;
                return (
                  <>
                    <DetailRow label="Part Code" value={r.partCode} mono />
                    <DetailRow label="Part Name" value={r.partName} />
                    <DetailRow label="Quantity" value={String(r.quantity)} mono />
                    <DetailRow label="Condition" value={r.condition} />
                    <DetailRow label="Warehouse Location" value={r.warehouseLocation} mono />
                    <DetailRow label="Linked Claim" value={r.claimRef || 'None'} mono />
                  </>
                );
              })()}

              {moduleKey === 'deliveryChalan' && (() => {
                const r = record as DeliveryChalanRecord;
                return (
                  <>
                    <DetailRow label="Recipient" value={r.recipientName} />
                    <DetailRow label="Destination City" value={r.destinationCity} />
                    <DetailRow label="Carrier" value={r.carrierName} />
                    <DetailRow label="Tracking Number" value={r.trackingNumber} mono />
                    <DetailRow label="Dispatch Date" value={r.dispatchDate} mono />
                    <DetailRow label="Parts Summary" value={r.partSummary} />
                    <DetailRow label="Quantity" value={String(r.quantity)} mono />
                    <DetailRow label="Linked WCR Part" value={r.wcrPartRef || 'None'} mono />
                  </>
                );
              })()}
            </dl>
          </section>

          {(record.reviewedBy || record.remarks) && (
            <section>
              <h3 className="text-xs font-semibold text-slate-500 tracking-wide mb-3">
                Review Outcome
              </h3>
              <dl className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {record.reviewedBy && <DetailRow label="Reviewed By" value={record.reviewedBy} />}
                {record.reviewedAt && (
                  <DetailRow label="Reviewed At" value={formatTimestamp(record.reviewedAt)} mono />
                )}
                {record.remarks && <DetailRow label="Remarks" value={record.remarks} />}
              </dl>
            </section>
          )}

          <section>
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide mb-3">
              Real-Time Status Timeline
            </h3>
            {recordEvents.length === 0 ? (
              <p className="text-xs text-slate-500">No status events recorded yet.</p>
            ) : (
              <ol className="space-y-3 border-l border-emerald-200 ml-2 pl-4">
                {recordEvents.map((ev) => (
                  <li key={ev.id} className="text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">
                        {ev.action} ({ev.fromStatus} → {ev.toStatus})
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {formatTimestamp(ev.createdAt)}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{ev.summary}</p>
                    {ev.remarks && (
                      <p className="text-slate-500 mt-0.5">Note: {ev.remarks}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {canEdit ? (
              <button
                type="button"
                onClick={() => onEdit(record)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Record
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Shield className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {currentUser.name} · {currentUser.authoritySummary}
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {canReview ? (
              <>
                <button
                  type="button"
                  onClick={() => onReview(record, 'Rejected')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => onReview(record, 'Approved')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve
                </button>
              </>
            ) : terminal ? (
              <span className="text-xs text-slate-500">Finalized ({record.status})</span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="px-4 py-2.5 grid grid-cols-3 gap-3 text-xs">
      <dt className="text-slate-500 font-medium">{label}</dt>
      <dd
        className={`col-span-2 text-slate-900 break-words ${mono ? 'font-mono tabular-nums' : ''}`}
      >
        {value}
      </dd>
    </div>
  );
}
