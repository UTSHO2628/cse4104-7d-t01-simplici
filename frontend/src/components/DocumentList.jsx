import { Link } from "react-router-dom";
import { FileText, Image, MessageSquare, Trash2, Type } from "lucide-react";
import { useI18n } from "../context/LanguageContext.jsx";
import { DomainBadge, StatusBadge } from "./ui/Badges.jsx";
import { Button } from "./ui/Button.jsx";
import { formatDate } from "../utils/format.js";

const typeIcon = { pdf: FileText, image: Image, text: Type };

function TypeLabel({ type }) {
  const { t } = useI18n();
  const Icon = typeIcon[type] || FileText;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink/80">
      <Icon className="h-4 w-4 text-muted" aria-hidden />
      {t(`type.${type}`)}
    </span>
  );
}

// Documents as a table on wide screens and as cards on phones.
export default function DocumentList({ items, full = false, onDelete }) {
  const { t, lang } = useI18n();
  const link = "font-semibold text-primary hover:underline";

  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-line/70 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#eef2fa] text-ink/80">
            <tr>
              <th scope="col" className="px-5 py-3.5 font-semibold">{t("table.title")}</th>
              <th scope="col" className="px-4 py-3.5 font-semibold">{t("table.domain")}</th>
              <th scope="col" className="hidden px-4 py-3.5 font-semibold lg:table-cell">{t("table.type")}</th>
              <th scope="col" className="px-4 py-3.5 font-semibold">{t("table.status")}</th>
              <th scope="col" className="px-4 py-3.5 font-semibold">{t("table.date")}</th>
              <th scope="col" className="px-5 py-3.5 text-right font-semibold">
                <span className={full ? "" : "sr-only"}>{t("table.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {items.map((doc) => (
              <tr key={doc.id} className="hover:bg-page">
                <td className="max-w-72 px-5 py-3.5">
                  <Link to={`/documents/${doc.id}`} className="block truncate font-medium text-ink hover:text-primary" title={doc.title}>
                    {doc.title}
                  </Link>
                </td>
                <td className="px-4 py-3.5"><DomainBadge domain={doc.domain} /></td>
                <td className="hidden px-4 py-3.5 lg:table-cell"><TypeLabel type={doc.source_type} /></td>
                <td className="px-4 py-3.5"><StatusBadge status={doc.status} /></td>
                <td className="whitespace-nowrap px-4 py-3.5 text-ink/80">{formatDate(doc.created_at, lang)}</td>
                <td className="px-5 py-3.5">
                  {full ? (
                    <div className="flex items-center justify-end gap-4">
                      <Link to={`/documents/${doc.id}`} className={link}>{t("action.open")}</Link>
                      <Link to={`/documents/${doc.id}/chat`} className={link}>{t("action.chat")}</Link>
                      <button type="button" onClick={() => onDelete(doc)} className="font-semibold text-danger hover:underline">
                        {t("action.delete")}
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <Button size="sm" variant="secondary" to={`/documents/${doc.id}`} className="min-w-24">{t("action.open")}</Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {items.map((doc) => (
          <li key={doc.id} className="rounded-2xl border border-line/70 bg-white p-4 shadow-sm">
            <Link to={`/documents/${doc.id}`} className="block font-semibold text-ink">{doc.title}</Link>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <DomainBadge domain={doc.domain} />
              <StatusBadge status={doc.status} />
              <TypeLabel type={doc.source_type} />
              <span className="text-xs text-muted">{formatDate(doc.created_at, lang)}</span>
            </div>
            {full && (
              <div className="mt-3 flex gap-2 border-t border-line/70 pt-3">
                <Button size="sm" variant="secondary" to={`/documents/${doc.id}`} className="flex-1">{t("action.open")}</Button>
                <Button size="sm" variant="neutral" to={`/documents/${doc.id}/chat`} aria-label={t("action.chat")}>
                  <MessageSquare className="h-4 w-4" aria-hidden />
                </Button>
                <Button size="sm" variant="dangerOutline" onClick={() => onDelete(doc)} aria-label={t("action.delete")}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
