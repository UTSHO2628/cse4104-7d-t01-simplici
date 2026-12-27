import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipboardPaste, FileUp, Inbox, UploadCloud } from "lucide-react";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { documentsApi } from "../api/services.js";
import { useApi } from "../utils/useApi.js";
import { pendingFile } from "../utils/pendingFile.js";
import { firstName, formatNumber } from "../utils/format.js";
import { Button } from "../components/ui/Button.jsx";
import { EmptyState, ErrorState, SkeletonRows } from "../components/ui/Feedback.jsx";
import DocumentList from "../components/DocumentList.jsx";

function StatCard({ value, label, accent, valueClass }) {
  return (
    <div className={`flex items-center gap-4 rounded-2xl border border-line/70 border-l-[6px] bg-white px-5 py-5 shadow-sm ${accent}`}>
      <span className={`text-3xl font-bold md:text-4xl ${valueClass}`}>{value}</span>
      <span className="text-sm text-ink/80">{label}</span>
    </div>
  );
}

export default function Dashboard() {
  const { t, errorText, lang } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  useDocumentTitle(t("nav.dashboard"));

  // API-09: the five newest documents and the total count
  const { data, error, loading, reload } = useApi((signal) => documentsApi.list({ limit: 5, page: 1 }, signal));

  const startWithFile = (file) => {
    if (!file) return;
    pendingFile.set(file);
    navigate("/documents/new");
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("dashboard.hello", { name: firstName(user?.name) })}</h1>
        <p className="mt-1 text-muted">{t("dashboard.subtitle")}</p>
      </div>

      <section
        aria-labelledby="new-doc-heading"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          startWithFile(e.dataTransfer.files?.[0]);
        }}
        className={`grid gap-6 rounded-2xl border-2 border-dashed p-6 transition-colors md:grid-cols-[1fr_auto] md:items-center md:p-8 ${
          dragging ? "border-primary bg-primary-100" : "border-primary/50 bg-primary-50"
        }`}
      >
        <div>
          <h2 id="new-doc-heading" className="text-xl font-bold">{t("dashboard.newTitle")}</h2>
          <p className="mt-1 text-ink/75">{t("dashboard.newText")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => inputRef.current?.click()}>
              <FileUp className="h-5 w-5" aria-hidden />
              {t("dashboard.upload")}
            </Button>
            <Button size="lg" variant="secondary" to="/documents/new?mode=text">
              <ClipboardPaste className="h-5 w-5" aria-hidden />
              {t("dashboard.paste")}
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => startWithFile(e.target.files?.[0])}
            />
          </div>
        </div>
        <div className="hidden h-36 w-72 flex-col items-center justify-center gap-2 rounded-xl border border-primary/30 bg-white/70 text-sm text-muted md:flex">
          <UploadCloud className="h-8 w-8 text-primary" aria-hidden />
          {t("dashboard.dropHere")}
        </div>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          value={loading && !data ? "…" : formatNumber(data?.total ?? 0, lang)}
          label={t("dashboard.totalDocs")}
          accent="border-l-primary"
          valueClass="text-primary"
        />
        <StatCard value={(user?.preferred_language || "bn").toUpperCase()} label={t("dashboard.defaultLanguage")} accent="border-l-ai" valueClass="text-ai" />
        <StatCard value={t(`level.${user?.default_level || "beginner"}`)} label={t("dashboard.defaultLevel")} accent="border-l-success" valueClass="text-success text-2xl md:text-3xl" />
      </div>

      <section className="mt-8" aria-labelledby="recent-heading">
        <div className="mb-3 flex items-end justify-between">
          <h2 id="recent-heading" className="text-xl font-bold">{t("dashboard.recent")}</h2>
          {data?.total > 0 && (
            <Link to="/history" className="text-sm font-semibold text-primary hover:underline">{t("dashboard.viewAll")}</Link>
          )}
        </div>
        {loading && !data ? (
          <div className="rounded-2xl border border-line/70 bg-white"><SkeletonRows rows={4} /></div>
        ) : error ? (
          <ErrorState message={errorText(error)} onRetry={reload} />
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={t("empty.noDocsTitle")}
            text={t("empty.noDocsText")}
            action={<Button to="/documents/new">{t("dashboard.upload")}</Button>}
          />
        ) : (
          <DocumentList items={data.items} />
        )}
      </section>
    </>
  );
}
