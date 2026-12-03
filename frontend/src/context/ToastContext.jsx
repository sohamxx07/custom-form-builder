import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext({
  toast: {
    success: () => {},
    error: () => {},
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
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { id, type, title, message }]);
      setTimeout(() => dismiss(id), 3500);
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (msg, title = 'Success') => push('success', msg, title),
      error: (msg, title = 'Error') => push('error', msg, title),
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
            const borderAccent = isSuccess
              ? 'border-l-emerald-500'
              : isError
              ? 'border-l-rose-500'
              : 'border-l-[#635BDB]';
            const Icon = isSuccess ? CheckCircle2 : isError ? AlertCircle : Info;
            const iconColor = isSuccess
              ? 'text-emerald-600'
              : isError
              ? 'text-rose-600'
              : 'text-[#635BDB]';

            return (
              <div
                key={item.id}
                role="status"
                className={`pointer-events-auto rounded-xl border border-[#E3E7F0] border-l-4 ${borderAccent} bg-white px-4 py-3 shadow-brand-lg flex items-start justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-150`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor}`} />
                  <div className="min-w-0 text-xs">
                    {item.title && <p className="font-bold text-[#172033]">{item.title}</p>}
                    <p className="text-[#68738A] leading-snug">{item.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="p-1 rounded-md text-[#68738A] hover:text-[#172033] hover:bg-[#F5F6FA] cursor-pointer shrink-0"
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
