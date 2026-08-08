import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';

export interface ToastData {
  id: string;
  message: string;
  subtitle?: string;
  icon?: string;
  color?: string;
}

interface ToastContextValue {
  toast: (data: Omit<ToastData, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>');
  return ctx;
}

function ToastItem({ toast, onDone }: { toast: ToastData; onDone: () => void }) {
  const [phase, setPhase] = useState<'enter' | 'idle' | 'exit'>('enter');

  useEffect(() => {
    const raf = requestAnimationFrame(() => setPhase('idle'));

    const dismissTimer = setTimeout(() => {
      setPhase('exit');
      setTimeout(onDone, 300);
    }, 2800);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(dismissTimer);
    };
  }, [onDone]);

  const handleClick = () => {
    setPhase('exit');
    setTimeout(onDone, 300);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={handleClick}
      className={`
        pointer-events-auto cursor-pointer relative overflow-hidden
        flex items-center gap-3 pl-3 pr-4 py-3 rounded-2xl
        bg-gradient-to-b from-white to-[#f8f9fb]
        border border-white/80
        shadow-[0_3px_0_#c8cdd2,0_6px_14px_rgba(0,0,0,0.1)]
        max-w-sm w-[calc(100vw-2rem)]
        transition-all duration-300 ease-out
        ${phase === 'enter' ? 'opacity-0 -translate-y-6 scale-95' : ''}
        ${phase === 'idle' ? 'opacity-100 translate-y-0 scale-100' : ''}
        ${phase === 'exit' ? 'opacity-0 -translate-y-4 scale-90' : ''}
      `}
    >
      {/* Glassy highlight */}
      <span className="absolute inset-x-1 top-0.5 h-[40%] rounded-t-xl bg-gradient-to-b from-white/60 to-transparent pointer-events-none" />

      {/* Colored left accent bar */}
      {toast.color && (
        <span
          className="relative w-[3px] self-stretch rounded-full shrink-0"
          style={{ backgroundColor: toast.color }}
        />
      )}

      {toast.icon && (
        <span className="relative text-2xl shrink-0">{toast.icon}</span>
      )}

      <div className="relative flex-1 min-w-0">
        <p className="font-bold text-blue-950 text-sm leading-tight">{toast.message}</p>
        {toast.subtitle && (
          <p className="text-[10px] text-gray-400 mt-0.5 leading-tight">{toast.subtitle}</p>
        )}
      </div>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback((data: Omit<ToastData, 'id'>) => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => [...prev, { ...data, id }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-label="Notifications"
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDone={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
