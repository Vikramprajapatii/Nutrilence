import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

/**
 * Global toast alert. Rendered by both the authenticated app shell and the
 * public website layout so feedback (e.g. "message sent") works everywhere.
 */
export const Toast: React.FC = () => {
  const { toastMessage, toastType } = useApp();

  if (!toastMessage) return null;

  return (
    <div
      className={`fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200 border ${
        toastType === 'error'
          ? 'bg-rose-600 border-rose-500/60'
          : 'bg-neutral-900 border-neutral-700/60'
      }`}
    >
      {toastType === 'error' ? (
        <AlertCircle size={16} className="text-white shrink-0" />
      ) : (
        <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
      )}
      <span>{toastMessage}</span>
    </div>
  );
};
