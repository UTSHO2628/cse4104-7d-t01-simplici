import { NavLink, Outlet, useLocation } from "react-router-dom";
import { ChartColumn, FilePlus2, History, House, LayoutDashboard, UserRound, Users } from "lucide-react";
import { useI18n } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { LanguageToggle, Logo, UserMenu } from "../components/AppChrome.jsx";

function SideLink({ to, icon: Icon, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      title={label}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium transition-colors md:justify-center lg:justify-start ${
          isActive ? "bg-primary text-white shadow-sm" : "text-ink hover:bg-white"
        }`
      }
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden />
      <span className="md:sr-only lg:not-sr-only">{label}</span>
    </NavLink>
  );
}

function BottomLink({ to, icon: Icon, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex flex-col items-center justify-center gap-1 py-2 text-xs font-semibold ${isActive ? "text-primary" : "text-muted"}`
      }
    >
      <Icon className="h-5 w-5" aria-hidden />
      {label}
    </NavLink>
  );
}

// Shell of all logged-in pages: top bar, sidebar (desktop and tablet) and bottom navigation (mobile).
export default function AppLayout() {
  const { t } = useI18n();
  const { isAdmin } = useAuth();
  const { pathname } = useLocation();
  const inAdmin = pathname.startsWith("/admin");

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
        {t("nav.skip")}
      </a>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white px-4 md:px-6">
        <Logo to={inAdmin ? "/admin" : "/dashboard"} admin={inAdmin} />
        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageToggle />
          <UserMenu />
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-20 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-[#eef3fb] p-3 md:flex lg:w-64 lg:p-4">
          <nav aria-label={t("nav.main")} className="flex flex-col gap-1.5">
            <SideLink to="/dashboard" icon={House} label={t("nav.dashboard")} />
            <SideLink to="/documents/new" icon={FilePlus2} label={t("nav.newDocument")} />
            <SideLink to="/history" icon={History} label={t("nav.history")} />
            <SideLink to="/profile" icon={UserRound} label={t("nav.profile")} />
          </nav>
          {isAdmin && (
            <nav aria-label={t("nav.admin")} className="flex flex-col gap-1.5">
              <p className="px-3 text-xs font-bold uppercase tracking-wider text-muted md:sr-only lg:not-sr-only">{t("nav.admin")}</p>
              <SideLink to="/admin" end icon={LayoutDashboard} label={t("nav.adminDashboard")} />
              <SideLink to="/admin/users" icon={Users} label={t("nav.users")} />
            </nav>
          )}
          <p className="mt-auto hidden px-3 text-xs leading-relaxed text-muted lg:block">{t("common.notAdvice")}</p>
        </aside>

        <main id="main" className="min-w-0 flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-10 md:pt-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      <nav aria-label={t("nav.main")} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <BottomLink to="/dashboard" icon={House} label={t("nav.home")} />
        <BottomLink to="/documents/new" icon={FilePlus2} label={t("nav.new")} />
        <BottomLink to="/history" icon={History} label={t("nav.history")} />
        {isAdmin ? (
          <BottomLink to="/admin" icon={ChartColumn} label={t("nav.admin")} />
        ) : (
          <BottomLink to="/profile" icon={UserRound} label={t("nav.me")} />
        )}
      </nav>
    </div>
  );
}
