import { CircleAlert, CircleCheck, Info, Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { useI18n } from "../../context/LanguageContext.jsx";
import { Button } from "./Button.jsx";

export function Spinner({ className = "h-5 w-5", label }) {
  const { t } = useI18n();
  return (
    <span role="status" className="inline-flex items-center gap-2 text-muted">
      <Loader2 className={`${className} animate-spin text-primary`} aria-hidden />
      {label ? <span className="text-sm">{label}</span> : <span className="sr-only">{t("common.loading")}</span>}
    </span>
  );
}

export function PageLoader({ label }) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner className="h-8 w-8" label={label || t("common.loading")} />
    </div>
  );
}

const tones = {
  info: { icon: Info, cls: "border-primary/20 bg-primary-50 text-primary" },
  success: { icon: CircleCheck, cls: "border-success/30 bg-success-50 text-success" },
  warning: { icon: TriangleAlert, cls: "border-warning/40 bg-warning-50 text-warning" },
  danger: { icon: CircleAlert, cls: "border-danger/30 bg-danger-50 text-danger" },
  ai: { icon: Info, cls: "border-ai/25 bg-ai-50 text-ai" },
};

export function Alert({ tone = "info", title, children, className = "", role }) {
  const { icon: Icon, cls } = tones[tone];
  return (
    <div role={role || (tone === "danger" ? "alert" : undefined)} className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${cls} ${className}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-0.5 text-ink/80" : "font-medium"}>{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action, className = "" }) {
  return (
    <div className={`flex flex-col items-center rounded-2xl border-2 border-dashed border-primary/30 bg-primary-50/60 px-6 py-10 text-center ${className}`}>
      {Icon && (
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary shadow-sm">
          <Icon className="h-6 w-6" aria-hidden />
        </span>
      )}
      <p className="text-base font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry, className = "" }) {
  const { t } = useI18n();
  return (
    <div role="alert" className={`flex flex-col items-center rounded-2xl border border-danger/25 bg-danger-50 px-6 py-8 text-center ${className}`}>
      <CircleAlert className="mb-2 h-7 w-7 text-danger" aria-hidden />
      <p className="font-semibold text-ink">{t("common.loadFailed")}</p>
      {message && <p className="mt-1 max-w-md text-sm text-muted">{message}</p>}
      {onRetry && (
        <Button variant="neutral" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden />
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div className="space-y-3 p-4" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-surface" />
      ))}
    </div>
  );
}

export function Card({ className = "", children, ...rest }) {
  return (
    <section className={`rounded-2xl border border-line/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05)] ${className}`} {...rest}>
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
