import { useCallback, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { ToastContext, type ToastPayload, type ToastTone } from './toastContext';
import './Toast.css';

interface ToastItem extends ToastPayload {
  id: string;
  tone: ToastTone;
}

/**
 * Purpose: Provides a global toast queue for mutation feedback and optimistic rollback alerts.
 * Why needed: Simulated MSW 500 failures must visibly inform users when an optimistic drag rolls back.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (payload: ToastPayload) => {
      const id = crypto.randomUUID();
      const tone: ToastTone = payload.tone ?? 'info';
      setToasts((prev) => [...prev.slice(-3), { id, ...payload, tone }]);
      window.setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item toast-${t.tone}`}>
            <span className="toast-icon">
              {t.tone === 'success' && <CheckCircle2 size={17} />}
              {t.tone === 'error' && <AlertTriangle size={17} />}
              {t.tone === 'info' && <Info size={17} />}
            </span>
            <div className="toast-content">
              <div className="toast-title">{t.title}</div>
              {t.message && <div className="toast-msg">{t.message}</div>}
            </div>
            <button className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
