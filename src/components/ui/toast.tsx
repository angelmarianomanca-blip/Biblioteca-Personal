'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';

export type ToastTone = 'default' | 'accent' | 'warn' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: ToastTone = 'default') => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        id="toast-stack"
        aria-live="polite"
        className="fixed top-20 right-5 sm:right-8 z-[80] flex flex-col items-end gap-2 pointer-events-none"
      >
        {toasts.map((t) => {
          const borderClass =
            t.tone === 'accent'
              ? 'border-[#D86928]/60 text-[#F4EFE6]'
              : t.tone === 'warn'
              ? 'border-[#E5A962]/60 text-[#F4EFE6]'
              : t.tone === 'error'
              ? 'border-red-500/60 text-[#F4EFE6]'
              : 'border-white/15 text-[#F4EFE6]';
          const dotClass =
            t.tone === 'warn'
              ? 'bg-[#E5A962]'
              : t.tone === 'error'
              ? 'bg-red-400'
              : 'bg-[#D86928]';

          return (
            <div
              key={t.id}
              className={`pointer-events-auto arko-pill rounded-full px-5 py-2.5 text-xs font-medium flex items-center gap-2.5 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200 ${borderClass}`}
            >
              <span className={`w-2 h-2 rounded-full ${dotClass} shrink-0`} />
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
