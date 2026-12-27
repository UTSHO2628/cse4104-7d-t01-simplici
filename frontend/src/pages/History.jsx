import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FilePlus2, Inbox, Search, SearchX } from "lucide-react";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { documentsApi } from "../api/services.js";
import { useApi, useDebounced } from "../utils/useApi.js";
import { Button } from "../components/ui/Button.jsx";
import { SelectField, inputClass } from "../components/ui/Form.jsx";
import { EmptyState, ErrorState, PageHeader, SkeletonRows } from "../components/ui/Feedback.jsx";
import { Pagination } from "../components/ui/Pagination.jsx";
import { ConfirmDialog } from "../components/ui/ConfirmDialog.jsx";
import DocumentList from "../components/DocumentList.jsx";

const LIMIT = 10;

export default function History() {
  const { t, errorText } = useI18n();
  const toast = useToast();
  useDocumentTitle(t("nav.history"));

  // Filters live in the address bar, so a filtered list can be bookmarked or reloaded.
  const [params, setParams] = useSearchParams();
  const domain = params.get("domain") || "";
  const type = params.get("type") || "";
  const status = params.get("status") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [search, setSearch] = useState(params.get("search") || "");
  const debouncedSearch = useDebounced(search.trim());

  const setParam = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, String(v));
      else next.delete(k);
    }
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get("search") || "") !== debouncedSearch) setParam({ search: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // API-09 with search, filters and paging
  const query = { page, limit: LIMIT, ...(debouncedSearch && { search: debouncedSearch }), ...(domain && { domain }), ...(type && { type }), ...(status && { status }) };
  const { data, error, loading, reload } = useApi((signal) => documentsApi.list(query, signal), [page, debouncedSearch, domain, type, status]);

  // A page number beyond the last page (old link) moves to the last page.
  useEffect(() => {
    if (data && data.items.length === 0 && data.total > 0 && page > 1) setParam({ page: Math.ceil(data.total / LIMIT) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const filtered = Boolean(debouncedSearch || domain || type || status);

  const onDelete = async () => {
    setDeleting(true);
    try {
      await documentsApi.remove(toDelete.id); // API-13
      toast.success(t("doc.deleted"));
      setToDelete(null);
      // Step back a page when the last item of a page was removed.
      if (data.items.length === 1 && page > 1) setParam({ page: page - 1 });
      else reload();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setDeleting(false);
    }
  };

  const all = (label) => ({ value: "", label });

  return (
    <>
      <PageHeader
        title={t("nav.history")}
        subtitle={t("history.subtitle")}
        actions={
          <Button to="/documents/new">
            <FilePlus2 className="h-4 w-4" aria-hidden />
            {t("nav.newDocument")}
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="relative">
          <label htmlFor="doc-search" className="sr-only">{t("history.search")}</label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="doc-search"
            type="search"
            value={search}
            maxLength={100}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("history.search")}
            className={`${inputClass(false)} h-11 pl-10`}
          />
        </div>
        <SelectField
          label={t("table.domain")}
          value={domain}
          onChange={(e) => setParam({ domain: e.target.value })}
          options={[all(t("history.allDomains")), ...["academic", "medical", "policy"].map((d) => ({ value: d, label: t(`domain.${d}`) }))]}
        />
        <SelectField
          label={t("table.type")}
          value={type}
          onChange={(e) => setParam({ type: e.target.value })}
          options={[all(t("history.allTypes")), ...["pdf", "image", "text"].map((v) => ({ value: v, label: t(`type.${v}`) }))]}
        />
        <SelectField
          label={t("table.status")}
          value={status}
          onChange={(e) => setParam({ status: e.target.value })}
          options={[all(t("history.allStatuses")), ...["uploaded", "processing", "ready", "failed"].map((v) => ({ value: v, label: t(`status.${v}`) }))]}
        />
      </div>

      {loading && !data ? (
        <div className="rounded-2xl border border-line/70 bg-white"><SkeletonRows rows={6} /></div>
      ) : error ? (
        <ErrorState message={errorText(error)} onRetry={reload} />
      ) : data.items.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={SearchX}
            title={t("empty.noMatchTitle")}
            text={t("empty.noMatchText")}
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setParams({}, { replace: true });
                }}
              >
                {t("history.clearFilters")}
              </Button>
            }
          />
        ) : (
          <EmptyState icon={Inbox} title={t("empty.noDocsTitle")} text={t("empty.noDocsText")} action={<Button to="/documents/new">{t("dashboard.upload")}</Button>} />
        )
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : ""} aria-busy={loading}>
          <DocumentList items={data.items} full onDelete={setToDelete} />
          <Pagination page={page} limit={LIMIT} total={data.total} onChange={(p) => setParam({ page: p })} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t("doc.deleteTitle")}
        message={t("doc.deleteText", { title: toDelete?.title || "" })}
        confirmLabel={t("action.delete")}
        loading={deleting}
        onConfirm={onDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
