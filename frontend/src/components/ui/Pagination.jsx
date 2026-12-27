import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "../../context/LanguageContext.jsx";
import { formatNumber } from "../../utils/format.js";

// "Showing 1 to 10 of 24" with Prev, page numbers and Next.
export function Pagination({ page, limit, total, onChange }) {
  const { t, lang } = useI18n();
  const pages = Math.max(1, Math.ceil(total / limit));
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  const btn = "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-semibold transition-colors";

  return (
    <nav aria-label={t("pagination.label")} className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-muted">
        {t("pagination.showing", { from: formatNumber(from, lang), to: formatNumber(to, lang), total: formatNumber(total, lang) })}
      </p>
      <div className="flex items-center gap-1">
        <button type="button" className={`${btn} text-primary hover:bg-primary-50 disabled:text-muted disabled:hover:bg-transparent`} disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
          {t("pagination.prev")}
        </button>
        {numbers.map((n) => (
          <button
            key={n}
            type="button"
            aria-current={n === page ? "page" : undefined}
            onClick={() => onChange(n)}
            className={`${btn} ${n === page ? "bg-primary text-white" : "text-ink hover:bg-primary-50"}`}
          >
            {formatNumber(n, lang)}
          </button>
        ))}
        <button type="button" className={`${btn} text-primary hover:bg-primary-50 disabled:text-muted disabled:hover:bg-transparent`} disabled={page >= pages} onClick={() => onChange(page + 1)}>
          {t("pagination.next")}
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </nav>
  );
}
