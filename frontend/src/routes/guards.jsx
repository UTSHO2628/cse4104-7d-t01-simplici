import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ServerOff } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useI18n } from "../context/LanguageContext.jsx";
import { PageLoader } from "../components/ui/Feedback.jsx";
import { Button } from "../components/ui/Button.jsx";
import Forbidden from "../pages/Forbidden.jsx";

function ServerUnavailable({ onRetry }) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <ServerOff className="h-10 w-10 text-danger" aria-hidden />
      <h1 className="text-xl font-bold">{t("errors.NETWORK_ERROR")}</h1>
      <p className="max-w-md text-muted">{t("auth.offlineHelp")}</p>
      <Button onClick={onRetry}>{t("common.retry")}</Button>
    </div>
  );
}

// Only logged-in users can open these pages. Others are sent to Login and come back after logging in.
export function ProtectedRoute({ role }) {
  const { status, user, retry } = useAuth();
  const location = useLocation();
  if (status === "loading") return <PageLoader />;
  if (status === "offline") return <ServerUnavailable onRetry={retry} />;
  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (role && user?.role !== role) return <Forbidden />;
  return <Outlet />;
}

// Where a user goes after logging in: back to the page that asked for login, else the home of the role.
export const homeAfterLogin = (state, isAdmin) => {
  const from = typeof state?.from === "string" ? state.from : null;
  if (from && from.startsWith("/") && !from.startsWith("//") && !["/login", "/register"].includes(from)) return from;
  return isAdmin ? "/admin" : "/dashboard";
};

// Login and Register are only for visitors; a logged-in user is sent on.
export function GuestRoute() {
  const { status, isAdmin } = useAuth();
  const location = useLocation();
  if (status === "loading") return <PageLoader />;
  if (status === "authenticated") return <Navigate to={homeAfterLogin(location.state, isAdmin)} replace />;
  return <Outlet />;
}
