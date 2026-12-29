import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function Modal({
  title,
  eyebrow,
  onClose,
  children,
  size = 'md',
  dismissible = true,
  headerExtra,
}) {
  const titleId = useId().replace(/:/g, '');
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && dismissible) onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => {
      const focusable = dialogRef.current?.querySelector(
        'input:not([type="hidden"]):not(.visually-hidden), textarea, select, button:not(.modal-close):not(.visually-hidden)'
      );
      focusable?.focus?.();
    }, 60);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [dismissible]);

  const content = (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && dismissible) onClose?.();
      }}
    >
      <section
        ref={dialogRef}
        className={`modal modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="modal-head">
          <div>
            {eyebrow ? <div className="modal-eyebrow">{eyebrow}</div> : null}
            <h2 id={titleId}>{title}</h2>
          </div>
          <div className="modal-head-actions">
            {headerExtra}
            {dismissible ? (
              <button
                type="button"
                className="modal-close"
                onClick={onClose}
                aria-label="关闭"
              >
                <X size={18} />
              </button>
            ) : null}
          </div>
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );

  return createPortal(content, document.body);
}
