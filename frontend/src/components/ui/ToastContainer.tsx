import React from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { ToastType, useToastStore } from '../../store/toastStore';

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />,
  error: <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />,
  warning: <TriangleAlert className="h-5 w-5 text-amber-600 shrink-0" />,
  info: <Info className="h-5 w-5 text-sky-600 shrink-0" />,
};

const borderStyles: Record<ToastType, string> = {
  success: 'border-emerald-200',
  error: 'border-rose-200',
  warning: 'border-amber-200',
  info: 'border-sky-200',
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none">
      {toasts.map((item) => (
        <div
          key={item.id}
          className={`pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-xl ${borderStyles[item.type]}`}
        >
          {icons[item.type]}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900">{item.title}</p>
            {item.description && (
              <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{item.description}</p>
            )}
            {item.actionLabel && item.onAction && (
              <button
                type="button"
                onClick={() => {
                  item.onAction?.();
                  removeToast(item.id);
                }}
                className="mt-2 text-xs font-semibold text-[#4D007D] hover:underline cursor-pointer"
              >
                {item.actionLabel} →
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeToast(item.id)}
            className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
