import { createContext, useContext, useState, useCallback, useRef } from "react";
import { CloseIcon } from "../components/Icons";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idCounter = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, { type = "info", actionLabel = null, onAction = null, duration = 3800 } = {}) => {
      const id = ++idCounter.current;
      setToasts((prev) => [...prev.slice(-3), { id, message, type, actionLabel, onAction }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast-item toast-${t.type}`}>
              <span className="toast-msg">{t.message}</span>
              <div className="toast-actions">
                {t.actionLabel && t.onAction && (
                  <button
                    type="button"
                    className="toast-undo-btn"
                    onClick={() => {
                      t.onAction();
                      dismissToast(t.id);
                    }}
                  >
                    {t.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  className="toast-close-btn"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Dismiss notification"
                >
                  <CloseIcon size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { showToast: () => {}, dismissToast: () => {} };
  }
  return ctx;
}
