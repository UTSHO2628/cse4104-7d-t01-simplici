import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { useI18n } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { initials } from "../utils/format.js";

export function Logo({ to = "/", admin = false, inverted = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 rounded-lg" aria-label="SimpliCI home">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg text-lg font-bold ${inverted ? "bg-white text-primary" : "bg-primary text-white"}`}>S</span>
      <span className={`text-xl font-bold tracking-tight ${inverted ? "text-white" : "text-primary"}`}>
        SimpliCI{admin && <span className="hidden sm:inline"> Admin</span>}
      </span>
    </Link>
  );
}

// EN | BN switch for the interface language.
export function LanguageToggle() {
  const { lang, setLang, t } = useI18n();
  const options = [
    { value: "en", label: "EN", title: "English" },
    { value: "bn", label: "BN", title: "বাংলা" },
  ];
  return (
    <div role="radiogroup" aria-label={t("common.interfaceLanguage")} className="inline-flex overflow-hidden rounded-lg border border-primary">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={lang === o.value}
          title={o.title}
          onClick={() => setLang(o.value)}
          className={`h-9 px-3 text-sm font-semibold transition-colors ${lang === o.value ? "bg-primary text-white" : "bg-white text-primary hover:bg-primary-50"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Avatar({ name, className = "h-9 w-9 text-sm" }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full border-2 border-primary/70 bg-primary-50 font-bold text-primary ${className}`} aria-hidden>
      {initials(name)}
    </span>
  );
}

// Avatar button with Profile, Admin and Log out.
export function UserMenu() {
  const { user, isAdmin, logout } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onLogout = async () => {
    setOpen(false);
    await logout();
    toast.success(t("auth.loggedOut"));
    navigate("/login", { replace: true });
  };

  const item = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-primary-50";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-primary-50"
      >
        <Avatar name={user?.name} />
        <span className="hidden max-w-36 truncate text-sm font-medium text-ink sm:block">{user?.name}</span>
        <ChevronDown className="h-4 w-4 text-primary" aria-hidden />
        <span className="sr-only">{t("nav.accountMenu")}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-line bg-white p-2 shadow-xl">
          <div className="border-b border-line px-3 pb-3 pt-1">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
            <p className="mt-1 text-xs font-semibold text-primary">{t(`role.${user?.role}`)}</p>
          </div>
          <div className="pt-2">
            <Link role="menuitem" to="/profile" className={item} onClick={() => setOpen(false)}>
              <UserRound className="h-4 w-4 text-primary" aria-hidden />
              {t("nav.profile")}
            </Link>
            {isAdmin && (
              <Link role="menuitem" to="/admin" className={item} onClick={() => setOpen(false)}>
                <LayoutDashboard className="h-4 w-4 text-primary" aria-hidden />
                {t("nav.adminDashboard")}
              </Link>
            )}
            <button role="menuitem" type="button" className={`${item} text-danger hover:bg-danger-50`} onClick={onLogout}>
              <LogOut className="h-4 w-4" aria-hidden />
              {t("nav.logout")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
