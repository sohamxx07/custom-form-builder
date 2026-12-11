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
              ? 'border-l-[#10B981]'
              : isError
              ? 'border-l-[#EF4444]'
              : isWarning
              ? 'border-l-[#F59E0B]'
              : 'border-l-[#4F46E5]';
            const Icon = isSuccess
              ? CheckCircle2
              : isError
              ? AlertCircle
              : isWarning
              ? AlertTriangle
              : Info;
            const iconColor = isSuccess
              ? 'text-[#10B981]'
              : isError
              ? 'text-[#EF4444]'
              : isWarning
              ? 'text-[#F59E0B]'
              : 'text-[#4F46E5]';

            return (
              <div
                key={item.id}
                role={isError ? 'alert' : 'status'}
                className={`pointer-events-auto rounded-xl border border-[#E2E8F0] border-l-4 ${borderAccent} bg-white px-4 py-3 shadow-elevated flex items-start justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-micro`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor}`} />
                  <div className="min-w-0 text-xs">
                    {item.title && <p className="font-bold text-[#0F172A]">{item.title}</p>}
                    <p className="text-[#475569] leading-snug">{item.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors duration-micro cursor-pointer shrink-0"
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
