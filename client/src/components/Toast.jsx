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
    }, 4200);
  }, []);

  const theme = {
    success: {
      card: 'border-pine-600/35 bg-surface-elevated text-ink',
      icon: <IconCheckCircle className="h-5 w-5 shrink-0 text-pine-600 dark:text-emerald-400" />,
    },
    error: {
      card: 'border-crimson-600/40 bg-surface-elevated text-ink',
      icon: <IconAlertTriangle className="h-5 w-5 shrink-0 text-crimson-600 dark:text-red-400" />,
    },
    info: {
      card: 'border-line-strong bg-surface-elevated text-ink',
      icon: <IconInfo className="h-5 w-5 shrink-0 text-cobalt-600 dark:text-blue-400" />,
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
              className={`animate-slideDown flex items-start gap-3 rounded-xl border p-3.5 text-sm shadow-popover ${item.card}`}
            >
              <div className="pt-0.5">{item.icon}</div>
              <div className="flex-1 font-medium leading-snug">{t.message}</div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="rounded-md p-1 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                aria-label="Dismiss"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
