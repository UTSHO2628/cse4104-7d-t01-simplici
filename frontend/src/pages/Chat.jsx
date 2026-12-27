import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Bot, FileQuestion, Send } from "lucide-react";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { documentsApi } from "../api/services.js";
import { useApi } from "../utils/useApi.js";
import { Alert, Card, EmptyState, ErrorState, PageLoader } from "../components/ui/Feedback.jsx";
import { Button } from "../components/ui/Button.jsx";
import { DomainBadge } from "../components/ui/Badges.jsx";

// Chat with document (wireframe S08). The page and the document come from the API now;
// the question and answer endpoints (API-18 to API-20) are connected with the AI pipeline in Week 08.
export default function Chat() {
  const { id } = useParams();
  const { t, errorText } = useI18n();
  const { data: doc, error, loading, reload } = useApi(() => documentsApi.get(id), [id]);
  useDocumentTitle(doc ? `${t("chat.title")}: ${doc.title}` : t("chat.title"));

  if (loading && !doc) return <PageLoader />;
  if (error?.status === 404) {
    return (
      <EmptyState icon={FileQuestion} title={t("doc.notFound")} text={t("doc.notFoundText")} action={<Button to="/history">{t("nav.history")}</Button>} className="mt-10" />
    );
  }
  if (error) return <ErrorState message={errorText(error)} onRetry={reload} />;

  const suggestions = [t("chat.suggest1"), t("chat.suggest2"), t("chat.suggest3")];

  return (
    <>
      <Link to={`/documents/${doc.id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t("chat.backToResult")}
      </Link>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("chat.title")}</h1>
        <DomainBadge domain={doc.domain} />
      </div>
      <p className="-mt-3 mb-5 truncate text-muted">{doc.title}</p>

      <Card className="flex min-h-[28rem] flex-col">
        <div className="flex-1 space-y-4 p-5 md:p-6" aria-live="polite">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ai-50 text-ai">
              <Bot className="h-5 w-5" aria-hidden />
            </span>
            <div className="max-w-xl rounded-2xl rounded-tl-sm border border-line/70 bg-page px-4 py-3 text-[15px] leading-relaxed">
              {t("chat.intro")}
            </div>
          </div>
          <Alert tone="ai" title={t("chat.pendingTitle")}>{t("chat.pendingText")}</Alert>
          <div>
            <p className="mb-2 text-sm font-semibold text-muted">{t("chat.suggestions")}</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <span key={s} className="rounded-full border border-primary/30 bg-white px-3 py-1.5 text-sm text-primary/70">{s}</span>
              ))}
            </div>
          </div>
        </div>
        <form className="flex items-center gap-2 border-t border-line/70 p-3 md:p-4" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="question" className="sr-only">{t("chat.inputLabel")}</label>
          <input
            id="question"
            disabled
            placeholder={t("chat.placeholderDisabled")}
            className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3.5 text-[15px] text-muted placeholder:text-muted"
          />
          <Button type="submit" disabled aria-label={t("chat.send")}>
            <Send className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{t("chat.send")}</span>
          </Button>
        </form>
      </Card>
      <p className="mt-3 text-xs text-muted">{t("common.notAdvice")}</p>
    </>
  );
}
