import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, FileQuestion, MessageSquare, Sparkles, Trash2 } from "lucide-react";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { documentsApi } from "../api/services.js";
import { useApi } from "../utils/useApi.js";
import { formatDate, formatNumber } from "../utils/format.js";
import { Button } from "../components/ui/Button.jsx";
import { Alert, Card, EmptyState, ErrorState, PageLoader, Spinner } from "../components/ui/Feedback.jsx";
import { Chip, DomainBadge, StatusBadge } from "../components/ui/Badges.jsx";
import { ConfirmDialog } from "../components/ui/ConfirmDialog.jsx";

// Pasted text: every paragraph is one numbered "page" (API-11).
function TextPages({ id }) {
  const { t, errorText, lang } = useI18n();
  const { data, error, loading, reload } = useApi(() => documentsApi.pages(id), [id]);
  const [current, setCurrent] = useState(0);

  if (loading) return <div className="p-8"><Spinner label={t("common.loading")} /></div>;
  if (error) return <ErrorState message={errorText(error)} onRetry={reload} />;
  const pages = data.pages;
  if (!pages.length) return <p className="p-6 text-muted">{t("doc.noText")}</p>;
  const page = pages[Math.min(current, pages.length - 1)];

  return (
    <div className="flex gap-3">
      <div className="hidden max-h-[28rem] w-16 shrink-0 flex-col gap-2 overflow-y-auto sm:flex" role="tablist" aria-label={t("doc.pages")}>
        {pages.map((p, i) => (
          <button
            key={p.page_number}
            type="button"
            role="tab"
            aria-selected={i === current}
            onClick={() => setCurrent(i)}
            className={`flex h-20 shrink-0 items-center justify-center rounded-lg border-2 bg-white text-sm font-semibold ${
              i === current ? "border-ink text-ink" : "border-line text-muted hover:border-primary/50"
            }`}
          >
            {formatNumber(p.page_number, lang)}
          </button>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <article className="min-h-72 rounded-xl border border-line bg-white p-5" role="tabpanel">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
            {t("doc.paragraph", { n: formatNumber(page.page_number, lang) })}
          </p>
          <p className="whitespace-pre-wrap leading-relaxed text-ink">{page.text_content}</p>
        </article>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-muted">
            {t("doc.paragraphOf", { n: formatNumber(current + 1, lang), total: formatNumber(pages.length, lang) })}
          </span>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>
              {t("pagination.prev")}
            </Button>
            <Button size="sm" variant="ghost" disabled={current >= pages.length - 1} onClick={() => setCurrent((c) => c + 1)}>
              {t("pagination.next")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// PDF or image: the file is downloaded from the signed link (API-12) and shown inside the page.
function FilePreview({ doc }) {
  const { t, errorText } = useI18n();
  const [state, setState] = useState({ url: null, error: null, loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let objectUrl = null;
    let active = true;
    setState({ url: null, error: null, loading: true });
    documentsApi
      .fileLink(doc.id)
      .then(({ url }) => documentsApi.downloadFile(url))
      .then((blob) => {
        if (!active) return;
        const type = doc.source_type === "pdf" ? "application/pdf" : blob.type;
        objectUrl = URL.createObjectURL(new Blob([blob], { type }));
        setState({ url: objectUrl, error: null, loading: false });
      })
      .catch((error) => active && setState({ url: null, error, loading: false }));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc.id, doc.source_type, attempt]);

  if (state.loading) return <div className="flex h-[28rem] items-center justify-center rounded-xl border border-line bg-white"><Spinner label={t("doc.loadingFile")} /></div>;
  if (state.error) return <ErrorState message={errorText(state.error)} onRetry={() => setAttempt((a) => a + 1)} />;

  return (
    <div>
      {doc.source_type === "pdf" ? (
        <iframe src={`${state.url}#navpanes=0&view=FitH`} title={doc.title} className="h-[32rem] w-full rounded-xl border border-line bg-white" />
      ) : (
        <div className="flex max-h-[32rem] justify-center overflow-auto rounded-xl border border-line bg-white p-3">
          <img src={state.url} alt={t("doc.imageAlt", { title: doc.title })} className="h-auto max-w-full object-contain" />
        </div>
      )}
      <div className="mt-3 flex justify-end">
        <Button size="sm" variant="ghost" href={state.url} target="_blank" rel="noreferrer">
          <ExternalLink className="h-4 w-4" aria-hidden />
          {t("doc.openNewTab")}
        </Button>
      </div>
    </div>
  );
}

const TABS = ["summary", "explain", "glossary", "actions", "alerts"];

// Right half of the split view. The AI results arrive with the Week 08 pipeline (API-14 to API-17).
function SimplificationPanel({ doc, language, level }) {
  const { t } = useI18n();
  const [tab, setTab] = useState("summary");
  return (
    <div>
      <div role="tablist" aria-label={t("doc.resultTabs")} className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls="result-panel"
            onClick={() => setTab(key)}
            className={`h-10 shrink-0 rounded-lg border px-4 text-sm font-semibold transition-colors ${
              tab === key ? "border-primary bg-primary text-white" : "border-primary/60 bg-white text-ink hover:bg-primary-50"
            }`}
          >
            {t(`doc.tab.${key}`)}
          </button>
        ))}
      </div>
      <Card id="result-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold">{t(`doc.tab.${tab}`)}</h2>
          <Chip tone="ai">
            <Sparkles className="mr-1 h-3.5 w-3.5" aria-hidden />
            {t("doc.simplifiedByAi")}
          </Chip>
        </div>
        <div className="mt-5 rounded-xl border border-dashed border-ai/40 bg-ai-50/60 p-5">
          <p className="font-semibold text-ink">{t("doc.aiPendingTitle")}</p>
          <p className="mt-1 text-sm text-ink/75">{t(`doc.aiPending.${tab}`)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">{t("doc.requestedOutput")}</span>
            <Chip>{t(`language.${language}`)}</Chip>
            <Chip>{t(`level.${level}`)}</Chip>
            <DomainBadge domain={doc.domain} />
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">{t("doc.aiWeek")}</p>
          <Button to={`/documents/${doc.id}/chat`}>
            <MessageSquare className="h-4 w-4" aria-hidden />
            {t("doc.chatAbout")}
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default function DocumentView() {
  const { id } = useParams();
  const { t, errorText, lang } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // API-10: document details
  const { data: doc, error, loading, reload } = useApi(() => documentsApi.get(id), [id]);
  useDocumentTitle(doc?.title || t("doc.title"));

  const language = location.state?.language || user?.preferred_language || "bn";
  const level = location.state?.level || user?.default_level || "beginner";

  const onDelete = async () => {
    setDeleting(true);
    try {
      await documentsApi.remove(id); // API-13
      toast.success(t("doc.deleted"));
      navigate("/history", { replace: true });
    } catch (err) {
      toast.error(errorText(err));
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  if (loading && !doc) return <PageLoader />;
  if (error?.status === 404) {
    return (
      <EmptyState
        icon={FileQuestion}
        title={t("doc.notFound")}
        text={t("doc.notFoundText")}
        action={<Button to="/history">{t("nav.history")}</Button>}
        className="mt-10"
      />
    );
  }
  if (error) return <ErrorState message={errorText(error)} onRetry={reload} />;

  return (
    <>
      <Link to="/history" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t("doc.backToHistory")}
      </Link>

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold tracking-tight md:text-3xl">{doc.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <DomainBadge domain={doc.domain} />
            <StatusBadge status={doc.status} />
            <Chip>{t(`type.${doc.source_type}`)}</Chip>
            <span className="text-muted">
              {t(`doc.${doc.source_type === "text" ? "paragraph" : "page"}Count${doc.page_count === 1 ? "One" : ""}`, { n: formatNumber(doc.page_count || 0, lang) })} ·{" "}
              {formatDate(doc.created_at, lang)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" to={`/documents/${doc.id}/chat`}>
            <MessageSquare className="h-4 w-4" aria-hidden />
            {t("action.chat")}
          </Button>
          <Button variant="dangerOutline" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="h-4 w-4" aria-hidden />
            {t("action.delete")}
          </Button>
        </div>
      </div>

      <Alert tone="warning" className="mb-6">{t("doc.reminder")}</Alert>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section aria-labelledby="original-heading" className="min-w-0">
          <h2 id="original-heading" className="mb-3 text-lg font-bold">{t("doc.original")}</h2>
          {doc.source_type === "text" ? <TextPages id={doc.id} /> : <FilePreview doc={doc} />}
        </section>
        <section aria-label={t("doc.result")} className="min-w-0">
          <SimplificationPanel doc={doc} language={language} level={level} />
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t("doc.deleteTitle")}
        message={t("doc.deleteText", { title: doc.title })}
        confirmLabel={t("action.delete")}
        loading={deleting}
        onConfirm={onDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
