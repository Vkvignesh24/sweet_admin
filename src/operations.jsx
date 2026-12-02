import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
export function Modal({ title, close, children, busy = false }) {
  const panel = useRef(null),
    state = useRef({ close, busy });
  state.current = { close, busy };
  useEffect(() => {
    const previous = document.activeElement,
      old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    const key = (e) => {
      if (e.key === 'Escape' && !state.current.busy) {
        e.preventDefault();
        state.current.close();
      }
      if (e.key === 'Tab') {
        const list = [
          ...panel.current.querySelectorAll(
            'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]'
          ),
        ].filter((el) => el.getClientRects().length);
        if (!list.length) {
          e.preventDefault();
          return;
        }
        const first = list[0],
          last = list[list.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === panel.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (
          !e.shiftKey &&
          (document.activeElement === last ||
            !panel.current.contains(document.activeElement))
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = old;
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <div
      className="modal-back"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
    >
      <section
        ref={panel}
        tabIndex={-1}
        className="modal panel stack"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        aria-busy={busy}
      >
        <div className="row between modal-title">
          <h2>{title}</h2>
          <button
            className="icon-btn"
            aria-label="Close dialog"
            disabled={busy}
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
