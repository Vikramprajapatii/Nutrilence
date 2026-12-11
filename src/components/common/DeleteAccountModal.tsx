import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import {
  accountDeletionService,
  DELETION_REASONS,
  type DeletionReason,
} from '../../services/accountDeletionService';

interface DeleteAccountModalProps {
  /** Whether the modal should be shown. */
  open: boolean;
  /** Close without submitting (also fired on overlay click / X). */
  onClose: () => void;
  /** Called after a request was submitted successfully (e.g. to refresh state). */
  onSubmitted?: () => void;
}

type Status = 'idle' | 'submitting' | 'success' | 'error';

const SUCCESS_MESSAGE =
  'Your account deletion request has been submitted successfully. The NutriLens team will review your request and manually process it.';

/**
 * "Request Account Deletion" dialog.
 *
 * This only SUBMITS a deletion request — it never deletes the account and it
 * never signs the user out. Identity is derived server-side (DB trigger); the
 * browser only sends the reason and optional feedback.
 */
export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  open,
  onClose,
  onSubmitted,
}) => {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  const [reason, setReason] = useState<DeletionReason | ''>('');
  const [feedback, setFeedback] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Guards against a double-click firing two inserts.
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      // Fresh form each time it opens.
      setReason('');
      setFeedback('');
      setAcknowledged(false);
      setStatus('idle');
      setErrorMessage(null);
      inFlightRef.current = false;
      return;
    }
    if (!mounted) return;
    setClosing(true);
    const timer = setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, 170);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!mounted) return null;

  const submitting = status === 'submitting';
  const canSubmit = reason !== '' && acknowledged && !submitting;

  const handleSubmit = async () => {
    if (inFlightRef.current || submitting) return;

    if (!reason) {
      setStatus('error');
      setErrorMessage('Please select a reason for deleting your account.');
      return;
    }
    if (!acknowledged) {
      setStatus('error');
      setErrorMessage('Please confirm that you understand this is a deletion request.');
      return;
    }

    inFlightRef.current = true;
    setStatus('submitting');
    setErrorMessage(null);

    try {
      await accountDeletionService.submitDeletionRequest({ reason, feedback });
      setStatus('success');
      onSubmitted?.();
    } catch (e) {
      setStatus('error');
      setErrorMessage(
        e instanceof Error ? e.message : 'Something went wrong. Please try again.'
      );
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs ${
        closing ? 'nl-modal-overlay-out' : 'nl-modal-overlay-in'
      }`}
      onClick={submitting ? undefined : onClose}
    >
      <div
        className={`bg-white rounded-3xl max-w-md w-full shadow-2xl border border-neutral-100 max-h-[90vh] overflow-y-auto ${
          closing ? 'nl-modal-card-out' : 'nl-modal-card-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {status === 'success' ? (
          <div className="p-6">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4 text-emerald-600">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="text-lg font-bold text-neutral-900 mb-1.5">
              Request Submitted
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed mb-6">
              {SUCCESS_MESSAGE}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 bg-neutral-950 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-start justify-between p-6 pb-4 border-b border-neutral-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600">
                  <ShieldAlert size={20} />
                </div>
                <h3 className="text-base font-bold text-neutral-900">
                  Request Account Deletion
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Warning */}
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <p className="text-xs leading-relaxed">
                  Your account will not be deleted immediately. Your request will be sent to the
                  NutriLens team for manual review.
                </p>
              </div>

              {/* Reason (required) */}
              <div>
                <label
                  htmlFor="deletion-reason"
                  className="block text-xs font-semibold text-neutral-800 mb-1.5"
                >
                  Reason for deletion <span className="text-rose-600">*</span>
                </label>
                <select
                  id="deletion-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value as DeletionReason)}
                  disabled={submitting}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:bg-neutral-50 disabled:opacity-60"
                >
                  <option value="" disabled>
                    Select a reason…
                  </option>
                  {DELETION_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {/* Feedback (optional) */}
              <div>
                <label
                  htmlFor="deletion-feedback"
                  className="block text-xs font-semibold text-neutral-800 mb-1.5"
                >
                  Additional feedback <span className="text-neutral-400 font-normal">(optional)</span>
                </label>
                <textarea
                  id="deletion-feedback"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  disabled={submitting}
                  rows={3}
                  maxLength={1000}
                  placeholder="Tell us anything that would help us improve (optional)."
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none disabled:bg-neutral-50 disabled:opacity-60"
                />
              </div>

              {/* Acknowledgement (required) */}
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  disabled={submitting}
                  className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 disabled:opacity-60"
                />
                <span className="text-xs text-neutral-600 leading-relaxed">
                  I understand that this is only a deletion request and my account will not be
                  deleted until the NutriLens team reviews and manually processes it.
                </span>
              </label>

              {/* Error */}
              {status === 'error' && errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
                  {errorMessage}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 p-6 pt-0">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 py-3 bg-neutral-100 text-neutral-700 rounded-xl text-xs font-bold hover:bg-neutral-200 transition-colors disabled:opacity-60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit}
                className="flex-1 py-3 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting ? 'Submitting…' : 'Confirm Deletion Request'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
