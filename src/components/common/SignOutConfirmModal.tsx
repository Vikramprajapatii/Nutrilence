import React, { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';

interface SignOutConfirmModalProps {
  /** Whether the confirmation should be shown. */
  open: boolean;
  /** Close without signing out (also fired when clicking outside the card). */
  onCancel: () => void;
  /** Confirmed — run the existing sign-out flow. */
  onConfirm: () => void;
}

/**
 * Small centered confirmation dialog shown before signing out. It keeps itself
 * mounted briefly after `open` turns false so the closing animation can play.
 */
export const SignOutConfirmModal: React.FC<SignOutConfirmModalProps> = ({
  open,
  onCancel,
  onConfirm,
}) => {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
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

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs ${
        closing ? 'nl-modal-overlay-out' : 'nl-modal-overlay-in'
      }`}
      onClick={onCancel}
    >
      <div
        className={`bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-100 ${
          closing ? 'nl-modal-card-out' : 'nl-modal-card-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center mb-4 text-rose-600">
          <LogOut size={22} />
        </div>

        <h3 className="text-lg font-bold text-neutral-900 mb-1.5">Sign Out</h3>
        <p className="text-xs text-neutral-600 leading-relaxed mb-6">
          Are you sure you want to sign out?
        </p>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 bg-neutral-100 text-neutral-700 rounded-xl text-xs font-bold hover:bg-neutral-200 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-3 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};
