import { BadgeCheck, Languages, Lock } from "lucide-react";
import { useI18n } from "../context/LanguageContext.jsx";
import { LanguageToggle, Logo } from "./AppChrome.jsx";

// Two-column frame of the Login and Register pages (wireframes S02 and S03).
export default function AuthShell({ heading, children }) {
  const { t } = useI18n();
  const points = [
    { icon: Languages, text: t("authShell.point1") },
    { icon: BadgeCheck, text: t("authShell.point2") },
    { icon: Lock, text: t("authShell.point3") },
  ];
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary to-[#2563eb] p-12 text-white lg:flex">
        <Logo inverted />
        <div className="max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">{heading}</h2>
          <p className="mt-4 text-lg text-white/80">{t("authShell.lead")}</p>
          <ul className="mt-10 space-y-4 rounded-2xl border border-white/25 bg-white/10 p-6">
            {points.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-[15px]">
                <p.icon className="h-5 w-5 shrink-0" aria-hidden />
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-white/70">{t("common.notAdvice")}</p>
      </aside>
      <div className="flex flex-col">
        <div className="flex h-16 items-center justify-between px-4 md:px-8">
          <div className="lg:invisible">
            <Logo />
          </div>
          <LanguageToggle />
        </div>
        <main className="flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center md:px-8">{children}</main>
      </div>
    </div>
  );
}
