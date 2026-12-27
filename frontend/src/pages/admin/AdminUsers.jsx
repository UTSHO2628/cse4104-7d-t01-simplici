import { useState } from "react";
import { Search, SearchX } from "lucide-react";
import { useI18n, useDocumentTitle } from "../../context/LanguageContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { adminApi } from "../../api/services.js";
import { useApi, useDebounced } from "../../utils/useApi.js";
import { Button } from "../../components/ui/Button.jsx";
import { SelectField, inputClass } from "../../components/ui/Form.jsx";
import { EmptyState, ErrorState, PageHeader, SkeletonRows } from "../../components/ui/Feedback.jsx";
import { StatusBadge } from "../../components/ui/Badges.jsx";
import { Pagination } from "../../components/ui/Pagination.jsx";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.jsx";

const LIMIT = 10;

export default function AdminUsers() {
  const { t, errorText } = useI18n();
  const { user: me } = useAuth();
  const toast = useToast();
  useDocumentTitle(t("nav.users"));

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search.trim());

  // API-30: list users (no passwords, no document content)
  const query = { page, limit: LIMIT, ...(debounced && { search: debounced }), ...(role && { role }), ...(status && { status }) };
  const { data, error, loading, reload, setData } = useApi((signal) => adminApi.users(query, signal), [page, debounced, role, status]);

  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  // API-31: deactivate or reactivate after confirmation
  const onConfirm = async () => {
    setSaving(true);
    try {
      const updated = await adminApi.setActive(target.id, !target.is_active);
      setData((d) => ({ ...d, items: d.items.map((u) => (u.id === updated.id ? updated : u)) }));
      toast.success(t(updated.is_active ? "admin.reactivated" : "admin.deactivated", { name: updated.name }));
      setTarget(null);
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const filterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <>
      <PageHeader title={t("nav.users")} subtitle={t("admin.usersSubtitle")} />

      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]">
        <div className="relative">
          <label htmlFor="user-search" className="sr-only">{t("admin.searchUsers")}</label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="user-search"
            type="search"
            value={search}
            maxLength={100}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t("admin.searchUsers")}
            className={`${inputClass(false)} h-11 pl-10`}
          />
        </div>
        <SelectField
          label={t("admin.role")}
          value={role}
          onChange={filterChange(setRole)}
          options={[
            { value: "", label: t("admin.allRoles") },
            { value: "user", label: t("role.user") },
            { value: "admin", label: t("role.admin") },
          ]}
        />
        <SelectField
          label={t("table.status")}
          value={status}
          onChange={filterChange(setStatus)}
          options={[
            { value: "", label: t("history.allStatuses") },
            { value: "active", label: t("status.active") },
            { value: "deactivated", label: t("status.deactivated") },
          ]}
        />
      </div>

      {loading && !data ? (
        <div className="rounded-2xl border border-line/70 bg-white"><SkeletonRows rows={5} /></div>
      ) : error ? (
        <ErrorState message={errorText(error)} onRetry={reload} />
      ) : data.items.length === 0 ? (
        <EmptyState icon={SearchX} title={t("admin.noUsers")} text={t("empty.noMatchText")} />
      ) : (
        <div className={loading ? "opacity-60" : ""} aria-busy={loading}>
          <div className="overflow-x-auto rounded-2xl border border-line/70 bg-white">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="bg-[#eef2fa] text-ink/80">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-semibold">{t("admin.name")}</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">{t("field.email")}</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">{t("admin.role")}</th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">{t("table.status")}</th>
                  <th scope="col" className="px-5 py-3.5 text-right font-semibold">{t("table.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {data.items.map((u) => (
                  <tr key={u.id} className="hover:bg-page">
                    <td className="px-5 py-3.5 font-medium">{u.name}</td>
                    <td className="px-4 py-3.5 text-ink/80">{u.email}</td>
                    <td className="px-4 py-3.5">{t(`role.${u.role}`)}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={u.is_active ? "active" : "deactivated"} /></td>
                    <td className="px-5 py-3.5 text-right">
                      {u.id === me.id ? (
                        <span className="pr-3 text-sm font-semibold text-muted">{t("admin.you")}</span>
                      ) : (
                        <Button size="sm" variant={u.is_active ? "dangerOutline" : "secondary"} className="min-w-28" onClick={() => setTarget(u)}>
                          {u.is_active ? t("admin.deactivate") : t("admin.reactivate")}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} limit={LIMIT} total={data.total} onChange={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        tone={target?.is_active ? "danger" : "primary"}
        title={target?.is_active ? t("admin.confirmDeactivateTitle", { name: target?.name }) : t("admin.confirmReactivateTitle", { name: target?.name })}
        message={target?.is_active ? t("admin.confirmDeactivateText") : t("admin.confirmReactivateText")}
        confirmLabel={target?.is_active ? t("admin.deactivate") : t("admin.reactivate")}
        loading={saving}
        onConfirm={onConfirm}
        onCancel={() => setTarget(null)}
      />
    </>
  );
}
