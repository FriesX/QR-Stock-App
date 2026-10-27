import { createContext, useCallback, useContext, useState } from 'react';
import { IconCheckCircle, IconAlertTriangle, IconInfo, IconClose } from './Icons';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback((message, kind = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 4000);
  }, []);

  const theme = {
    success: {
      card: 'bg-white border-emerald-300 text-slate-800 shadow-lg',
      icon: <IconCheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />,
      stripe: 'bg-emerald-500',
    },
    error: {
      card: 'bg-white border-rose-300 text-slate-800 shadow-lg',
      icon: <IconAlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />,
      stripe: 'bg-rose-500',
    },
    info: {
      card: 'bg-white border-slate-300 text-slate-800 shadow-lg',
      icon: <IconInfo className="w-5 h-5 text-slate-600 shrink-0" />,
      stripe: 'bg-slate-500',
    },
  };

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        className="no-print fixed right-4 top-4 z-50 flex max-w-sm flex-col gap-2.5 sm:max-w-md"
        aria-live="polite"
        role="region"
      >
        {toasts.map((t) => {
          const item = theme[t.kind] || theme.info;
          return (
            <div
              key={t.id}
              role="status"
              className={`animate-slideDown relative flex items-start gap-3 overflow-hidden rounded-xl border p-3.5 text-sm transition-all ${item.card}`}
            >
              <div className={`absolute bottom-0 left-0 top-0 w-1 ${item.stripe}`} />
              <div className="pt-0.5">{item.icon}</div>
              <div className="flex-1 font-medium leading-snug">{t.message}</div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                aria-label="Dismiss"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
