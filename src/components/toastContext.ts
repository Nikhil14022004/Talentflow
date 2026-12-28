import { createContext, useContext } from 'react';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastPayload {
  title: string;
  message?: string;
  tone?: ToastTone;
}

export interface ToastContextValue {
  notify: (payload: ToastPayload) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Purpose: Hook to trigger toast notifications from any feature component or mutation handler.
 * Why needed: Separated from ToastProvider so React Fast Refresh stays warning-free.
 */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
