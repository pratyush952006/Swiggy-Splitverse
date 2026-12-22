import React from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((t) => {
        const styles =
          t.type === 'success'
            ? 'bg-[#1C1C28] text-white border-[#1BA672]'
            : t.type === 'error'
            ? 'bg-red-600 text-white border-red-400'
            : 'bg-[#1C1C28] text-white border-[#FC8019]';
        return (
          <div
            key={t.id}
            className={`animate-slide-up flex items-start gap-2.5 rounded-2xl border-l-4 px-4 py-3 shadow-2xl text-sm font-medium ${styles}`}
          >
            {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#1BA672] shrink-0 mt-0.5" />}
            {t.type === 'error' && <AlertTriangle className="w-4 h-4 text-white shrink-0 mt-0.5" />}
            {t.type === 'info' && <Info className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              onClick={() => onDismiss(t.id)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
