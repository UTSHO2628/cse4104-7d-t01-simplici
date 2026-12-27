import { useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Users } from "lucide-react";
import { useI18n, useDocumentTitle } from "../../context/LanguageContext.jsx";
import { adminApi } from "../../api/services.js";
import { useApi } from "../../utils/useApi.js";
import { formatDate, formatNumber, isoDay } from "../../utils/format.js";
import { Button } from "../../components/ui/Button.jsx";
import { Card, ErrorState, PageHeader, PageLoader } from "../../components/ui/Feedback.jsx";
import { SelectField } from "../../components/ui/Form.jsx";

// Series colours checked with the colour-blind palette validator (light surface): both pass.
const SERIES = [
  { key: "documents", color: "#2563EB" },
  { key: "users", color: "#C2410C" },
];

function StatTile({ value, label, bar }) {
  const { lang } = useI18n();
  return (
    <div className="overflow-hidden rounded-2xl border border-line/70 bg-white shadow-sm">
      <div className={`h-1.5 ${bar}`} aria-hidden />
      <div className="px-5 py-4">
        <p className="text-3xl font-bold text-ink md:text-4xl">{formatNumber(value, lang)}</p>
        <p className="mt-1 text-sm text-muted">{label}</p>
      </div>
    </div>
  );
}

function ActivityChart({ series }) {
  const { t, lang } = useI18n();
  const [asTable, setAsTable] = useState(false);
  const rows = series.map((d) => ({ ...d, label: formatDate(d.date, lang, false) }));
  const names = { documents: t("admin.newDocuments"), users: t("admin.newUsers") };

  return (
    <Card className="p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{t("admin.activity")}</h2>
        <Button size="sm" variant="ghost" onClick={() => setAsTable((v) => !v)} aria-pressed={asTable}>
          {asTable ? t("admin.showChart") : t("admin.showTable")}
        </Button>
      </div>
      {asTable ? (
        <div className="max-h-80 overflow-auto rounded-xl border border-line/70">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-[#eef2fa] text-left">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">{t("table.date")}</th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">{names.documents}</th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">{names.users}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {rows.map((r) => (
                <tr key={r.date}>
                  <td className="px-4 py-2">{formatDate(r.date, lang)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatNumber(r.documents, lang)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatNumber(r.users, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-72" role="img" aria-label={t("admin.chartLabel")}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
              <CartesianGrid stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#6b7280", fontSize: 12 }} tickLine={false} axisLine={{ stroke: "#d1d5db" }} minTickGap={24} />
              <YAxis allowDecimals={false} tick={{ fill: "#6b7280", fontSize: 12 }} tickLine={false} axisLine={false} />
              <Tooltip
                formatter={(value, key) => [formatNumber(value, lang), names[key]]}
                labelStyle={{ color: "#111827", fontWeight: 600 }}
                contentStyle={{ borderRadius: 12, borderColor: "#d1d5db" }}
              />
              <Legend formatter={(key) => <span style={{ color: "#111827" }}>{names[key]}</span>} iconType="plainline" />
              {SERIES.map((s) => (
                <Line key={s.key} type="linear" dataKey={s.key} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export default function AdminDashboard() {
  const { t, errorText, lang } = useI18n();
  useDocumentTitle(t("nav.adminDashboard"));
  const [days, setDays] = useState("30");

  const range = useMemo(() => {
    const to = new Date();
    const from = new Date(to.getTime() - (Number(days) - 1) * 86400000);
    return { from: isoDay(from), to: isoDay(to) };
  }, [days]);

  // API-26: totals and daily counts. Numbers only, never document content.
  const { data, error, loading, reload } = useApi(() => adminApi.stats(range), [range.from, range.to]);

  const period = useMemo(() => {
    if (!data) return null;
    return data.series.reduce((sum, d) => ({ users: sum.users + d.users, documents: sum.documents + d.documents }), { users: 0, documents: 0 });
  }, [data]);

  return (
    <>
      <PageHeader
        title={t("nav.adminDashboard")}
        subtitle={t("admin.subtitle")}
        actions={
          <SelectField
            label={t("admin.range")}
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="w-48"
            options={["7", "30", "90"].map((d) => ({ value: d, label: t("admin.lastDays", { n: formatNumber(d, lang) }) }))}
          />
        }
      />

      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={errorText(error)} onRetry={reload} />
      ) : (
        <div className={`space-y-6 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile value={data.totals.users} label={t("admin.users")} bar="bg-primary" />
            <StatTile value={data.totals.documents} label={t("admin.documents")} bar="bg-ai" />
            <StatTile value={data.totals.simplifications} label={t("admin.simplifications")} bar="bg-success" />
            <StatTile value={data.totals.chat_messages} label={t("admin.chatQuestions")} bar="bg-warning" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <ActivityChart series={data.series} />
            <Card className="flex flex-col gap-4 p-6">
              <h2 className="text-lg font-bold">{t("admin.inPeriod", { n: formatNumber(days, lang) })}</h2>
              <dl className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-line/70 pb-3">
                  <dt className="text-muted">{t("admin.newUsers")}</dt>
                  <dd className="text-2xl font-bold tabular-nums">{formatNumber(period.users, lang)}</dd>
                </div>
                <div className="flex items-baseline justify-between border-b border-line/70 pb-3">
                  <dt className="text-muted">{t("admin.newDocuments")}</dt>
                  <dd className="text-2xl font-bold tabular-nums">{formatNumber(period.documents, lang)}</dd>
                </div>
              </dl>
              <p className="text-sm italic text-muted">{t("admin.privacyNote")}</p>
              <p className="text-sm text-muted">{t("admin.week09Note")}</p>
              <Button variant="secondary" to="/admin/users" className="mt-auto">
                <Users className="h-4 w-4" aria-hidden />
                {t("admin.manageUsers")}
              </Button>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
