import { ShieldAlert } from "lucide-react";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { Button } from "../components/ui/Button.jsx";

// Shown when a logged-in user opens a page of another role (for example a User opening /admin).
export default function Forbidden() {
  const { t } = useI18n();
  useDocumentTitle(t("forbidden.title"));
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
      <ShieldAlert className="h-12 w-12 text-danger" aria-hidden />
      <p className="text-sm font-bold text-danger">403</p>
      <h1 className="text-2xl font-bold">{t("forbidden.title")}</h1>
      <p className="max-w-md text-muted">{t("forbidden.text")}</p>
      <Button to="/dashboard" className="mt-2">
        {t("common.backToDashboard")}
      </Button>
    </div>
  );
}
