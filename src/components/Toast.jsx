import { useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => dismissRef.current?.(), toast.duration || 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  return (
    <div className={`toast ${toast.tone === 'error' ? 'toast-error' : ''}`} role="status" aria-live="polite">
      <span className="toast-icon">
        <Check size={14} strokeWidth={2} />
      </span>
      <span className="toast-text">{toast.message}</span>
      {toast.action ? (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            toast.action.onClick();
            dismissRef.current?.();
          }}
        >
          {toast.action.label}
        </button>
      ) : null}
      <button type="button" className="toast-close" onClick={() => dismissRef.current?.()} aria-label="关闭提示">
        <X size={15} />
      </button>
    </div>
  );
}
