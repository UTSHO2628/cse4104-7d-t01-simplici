import { useI18n } from "../../context/LanguageContext.jsx";

const pill = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap";

const domainStyles = {
  academic: "border-academic/40 bg-academic-50 text-academic",
  medical: "border-medical/40 bg-medical-50 text-medical",
  policy: "border-policy/40 bg-policy-50 text-policy",
};

const statusStyles = {
  ready: "border-success/40 bg-success-50 text-success",
  uploaded: "border-primary/30 bg-primary-50 text-primary",
  processing: "border-warning/40 bg-warning-50 text-warning",
  failed: "border-danger/40 bg-danger-50 text-danger",
  active: "border-success/40 bg-success-50 text-success",
  deactivated: "border-danger/40 bg-danger-50 text-danger",
};

export function DomainBadge({ domain }) {
  const { t } = useI18n();
  return <span className={`${pill} ${domainStyles[domain] || "border-line text-muted"}`}>{t(`domain.${domain}`)}</span>;
}

export function StatusBadge({ status }) {
  const { t } = useI18n();
  return <span className={`${pill} ${statusStyles[status] || "border-line text-muted"}`}>{t(`status.${status}`)}</span>;
}

export function Chip({ children, tone = "neutral" }) {
  const tones = {
    neutral: "border-line bg-white text-ink",
    ai: "border-ai/40 bg-ai-50 text-ai",
    primary: "border-primary/30 bg-primary-50 text-primary",
  };
  return <span className={`${pill} ${tones[tone]}`}>{children}</span>;
}
