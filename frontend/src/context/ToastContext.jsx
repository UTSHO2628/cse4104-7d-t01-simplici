import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CircleCheck, CircleX, Info, X } from "lucide-react";
import { useI18n } from "./LanguageContext.jsx";

const ToastContext = createContext(null);
let counter = 0;

const styles = {
  success: { icon: CircleCheck, cls: "border-success/30 bg-success-50 text-success" },
  error: { icon: CircleX, cls: "border-danger/30 bg-danger-50 text-danger" },
  info: { icon: Info, cls: "border-primary/25 bg-primary-50 text-primary" },
};

// Short success, error and info messages shown in a corner of the screen.
export function ToastProvider({ children }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (type, message) => {
      if (!message) return;
      const id = ++counter;
      setToasts((list) => [...list.slice(-2), { id, type, message }]);
      setTimeout(() => remove(id), type === "error" ? 6000 : 4000);
    },
    [remove],
  );

  const api = useMemo(
    () => ({
      success: (m) => push("success", m),
      error: (m) => push("error", m),
      info: (m) => push("info", m),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 bottom-20 z-[60] flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:top-20 md:bottom-auto md:items-end"
      >
        {toasts.map((toast) => {
          const { icon: Icon, cls } = styles[toast.type];
          return (
            <div
              key={toast.id}
              role={toast.type === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${cls}`}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <p className="flex-1 text-ink">{toast.message}</p>
              <button type="button" onClick={() => remove(toast.id)} className="text-muted hover:text-ink" aria-label={t("common.close")}>
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
