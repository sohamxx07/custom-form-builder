import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext({
  toast: {
    success: () => {},
    error: () => {},
    warning: () => {},
    info: () => {},
  },
});

export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
  const [items, setItems] = useState([]);

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type, message, title = '') => {
      if (!message) return;
      setItems((prev) => {
        if (prev.some((item) => item.type === type && item.message === message)) {
          return prev;
        }
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        setTimeout(() => dismiss(id), 3500);
        return [...prev.slice(-3), { id, type, title, message }];
      });
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (msg, title = 'Success') => push('success', msg, title),
      error: (msg, title = 'Error') => push('error', msg, title),
      warning: (msg, title = 'Warning') => push('warning', msg, title),
      info: (msg, title = 'Notice') => push('info', msg, title),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      {/* Accessible Global Toast Viewport */}
      {items.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        >
          {items.map((item) => {
            const isSuccess = item.type === 'success';
            const isError = item.type === 'error';
            const isWarning = item.type === 'warning';
            const borderAccent = isSuccess
              ? 'border-l-[#35C98A]'
              : isError
              ? 'border-l-[#EF747B]'
              : isWarning
              ? 'border-l-[#E9B45B]'
              : 'border-l-[#45CDBB]';
            const Icon = isSuccess
              ? CheckCircle2
              : isError
              ? AlertCircle
              : isWarning
              ? AlertTriangle
              : Info;
            const iconColor = isSuccess
              ? 'text-[#35C98A]'
              : isError
              ? 'text-[#EF747B]'
              : isWarning
              ? 'text-[#E9B45B]'
              : 'text-[#45CDBB]';

            return (
              <div
                key={item.id}
                role={isError ? 'alert' : 'status'}
                className={`pointer-events-auto rounded-xl border border-[#29374A] border-l-4 ${borderAccent} bg-[#151F30] px-4 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.45)] flex items-start justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-micro`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor}`} />
                  <div className="min-w-0 text-xs">
                    {item.title && <p className="font-bold text-[#F4F7FB]">{item.title}</p>}
                    <p className="text-[#9AA9BC] leading-snug">{item.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="p-1 rounded-md text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#1B293B] transition-colors duration-micro cursor-pointer shrink-0"
                  aria-label="Close notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
};
