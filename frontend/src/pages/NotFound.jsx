import { FileQuestion } from "lucide-react";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { Button } from "../components/ui/Button.jsx";
import { Logo } from "../components/AppChrome.jsx";

export default function NotFound() {
  const { t } = useI18n();
  const { status } = useAuth();
  useDocumentTitle(t("notFound.title"));
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center border-b border-line bg-white px-4 md:px-6">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <FileQuestion className="h-12 w-12 text-primary" aria-hidden />
        <p className="text-sm font-bold text-primary">404</p>
        <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
        <p className="max-w-md text-muted">{t("notFound.text")}</p>
        <Button to={status === "authenticated" ? "/dashboard" : "/"} className="mt-2">
          {status === "authenticated" ? t("common.backToDashboard") : t("common.backHome")}
        </Button>
      </main>
    </div>
  );
}
