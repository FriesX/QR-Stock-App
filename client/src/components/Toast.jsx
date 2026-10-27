import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

/** Bouncy toast notifications. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, kind = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  const colors = {
    success: 'from-teal-500 to-emerald-600',
    error: 'from-rose-500 to-red-600',
    info: 'from-indigo-500 to-violet-600',
  };

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="no-print fixed right-4 top-4 z-50 flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`animate-toast rounded-xl bg-gradient-to-r px-4 py-3 text-sm font-semibold text-white shadow-glow ${colors[t.kind]}`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
