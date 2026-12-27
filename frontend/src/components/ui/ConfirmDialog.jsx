import { useEffect, useId, useRef } from "react";
import { TriangleAlert } from "lucide-react";
import { useI18n } from "../../context/LanguageContext.jsx";
import { Button } from "./Button.jsx";

// Confirmation dialog built on the native <dialog> element (focus is kept inside, Esc closes it).
export function ConfirmDialog({ open, title, message, confirmLabel, tone = "danger", loading = false, onConfirm, onCancel, children }) {
  const { t } = useI18n();
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const cancel = () => {
    if (!loading) onCancel();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      onClick={(e) => {
        if (e.target === ref.current) cancel();
      }}
      className="m-auto w-[min(92vw,30rem)] rounded-2xl bg-white p-0 text-ink shadow-2xl"
    >
      <form
        method="dialog"
        className="p-6"
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm();
        }}
      >
        <div className="flex items-start gap-4">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone === "danger" ? "bg-danger-50 text-danger" : "bg-primary-50 text-primary"}`}>
            <TriangleAlert className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-bold">
              {title}
            </h2>
            {message && <p className="mt-1 text-sm text-muted">{message}</p>}
            {children && <div className="mt-4">{children}</div>}
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="neutral" onClick={cancel} disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" variant={tone === "danger" ? "danger" : "primary"} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
