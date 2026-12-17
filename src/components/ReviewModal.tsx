import { useEffect, useState } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import { reviewWarrantyRecord } from '../db/localWarrantyDb';
import type { DemoUser } from '../types/auth';
import { MODULE_CONFIGS, type ModuleKey, type WarrantyRecord } from '../types/warranty';

interface ReviewModalProps {
  isOpen: boolean;
  moduleKey: ModuleKey;
  record: WarrantyRecord | null;
  decision: 'Approved' | 'Rejected';
  currentUser: DemoUser;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ReviewModal({
  isOpen,
  moduleKey,
  record,
  decision,
  currentUser,
  onClose,
  onSuccess,
}: ReviewModalProps) {
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRemarks('');
      setError(null);
    }
  }, [isOpen, record?.id, decision]);

  if (!isOpen || !record) return null;

  const config = MODULE_CONFIGS[moduleKey];
  const isApprove = decision === 'Approved';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await reviewWarrantyRecord(moduleKey, record, decision, remarks, currentUser);
      onSuccess(
        `${config.label} ${record.recordNumber} ${isApprove ? 'approved' : 'rejected'} by ${currentUser.name}.`,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update approval status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-modal-title"
        className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            {isApprove ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
            ) : (
              <XCircle className="w-5 h-5 text-red-700" />
            )}
            <h2 id="review-modal-title" className="text-base font-semibold text-slate-900">
              {isApprove ? 'Approve' : 'Reject'} {config.label}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="text-sm text-slate-600">
            Confirm status change for{' '}
            <span className="font-mono font-semibold text-slate-900">
              {record.recordNumber}
            </span>{' '}
            from <span className="font-medium text-slate-800">{record.status}</span> to{' '}
            <span
              className={`font-semibold ${isApprove ? 'text-emerald-700' : 'text-red-700'}`}
            >
              {decision}
            </span>
            .
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              {isApprove ? 'Approval Remarks (Optional)' : 'Rejection Reason (Required)'}
              {!isApprove && <span className="text-red-600 ml-0.5">*</span>}
            </span>
            <textarea
              rows={3}
              required={!isApprove}
              maxLength={500}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                isApprove
                  ? 'Add verification note or sign-off comment...'
                  : 'Specify why this record is rejected...'
              }
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-60 transition-colors cursor-pointer ${
                isApprove
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-red-700 hover:bg-red-800'
              }`}
            >
              {submitting
                ? 'Updating...'
                : isApprove
                  ? 'Confirm Approval'
                  : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
