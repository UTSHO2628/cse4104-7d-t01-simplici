import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, BellRing, FileText, GraduationCap, Languages, Lock, MessageSquare, ScrollText, Sparkles, Stethoscope, Upload } from "lucide-react";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { systemApi } from "../api/services.js";
import { Button } from "../components/ui/Button.jsx";
import { LanguageToggle, Logo } from "../components/AppChrome.jsx";

const REPO_URL = "https://github.com/UTSHO2628/cse4104-7d-t01-simplici";

// Live status of the backend (API-32), shown in the footer.
function ServerStatus() {
  const { t } = useI18n();
  const [state, setState] = useState("checking");
  useEffect(() => {
    let active = true;
    systemApi
      .health()
      .then((h) => active && setState(h.database === "up" ? "online" : "degraded"))
      .catch(() => active && setState("offline"));
    return () => {
      active = false;
    };
  }, []);
  const dot = { checking: "bg-gray-400", online: "bg-green-400", degraded: "bg-amber-400", offline: "bg-red-400" }[state];
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span className={`h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden />
      {t(`landing.server.${state}`)}
    </span>
  );
}

// Illustration: a dense notice on the left becomes a short, cited explanation on the right.
function HeroCard() {
  const { t } = useI18n();
  return (
    <div className="relative mx-auto w-full max-w-lg" aria-hidden>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted">
          <FileText className="h-4 w-4" /> {t("landing.hero.original")}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">{t("landing.hero.originalText")}</p>
      </div>
      <div className="relative -mt-4 ml-6 rounded-2xl border border-ai/30 bg-white p-5 shadow-xl sm:ml-12">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-ai/40 bg-ai-50 px-2.5 py-0.5 text-xs font-semibold text-ai">
            <Sparkles className="h-3.5 w-3.5" /> {t("landing.hero.simplified")}
          </span>
          <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold">বাংলা</span>
          <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold">{t("level.beginner")}</span>
        </div>
        <p className="mt-3 text-[15px] leading-relaxed text-ink">{t("landing.hero.simpleText")}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="rounded-full border border-primary/40 bg-primary-50 px-2.5 py-0.5 text-xs font-bold text-primary">p.2</span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
            <BadgeCheck className="h-4 w-4" /> {t("landing.hero.verified")}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { t } = useI18n();
  const { status, isAdmin } = useAuth();
  const loggedIn = status === "authenticated";
  useDocumentTitle(t("landing.title"));

  const steps = [
    { n: 1, icon: Upload, title: t("landing.steps.upload"), text: t("landing.steps.uploadText"), cls: "border-primary text-primary bg-primary-50" },
    { n: 2, icon: Languages, title: t("landing.steps.simplify"), text: t("landing.steps.simplifyText"), cls: "border-ai text-ai bg-ai-50" },
    { n: 3, icon: MessageSquare, title: t("landing.steps.ask"), text: t("landing.steps.askText"), cls: "border-success text-success bg-success-50" },
  ];
  const domains = [
    { icon: GraduationCap, title: t("domain.academic"), text: t("landing.domains.academicText"), cls: "border-l-academic text-academic" },
    { icon: Stethoscope, title: t("domain.medical"), text: t("landing.domains.medicalText"), cls: "border-l-medical text-medical" },
    { icon: ScrollText, title: t("domain.policy"), text: t("landing.domains.policyText"), cls: "border-l-policy text-policy" },
  ];
  const features = [
    { icon: Languages, label: t("landing.features.bilingual") },
    { icon: BadgeCheck, label: t("landing.features.citations") },
    { icon: BellRing, label: t("landing.features.alerts") },
    { icon: Lock, label: t("landing.features.private") },
  ];

  return (
    <div className="min-h-dvh bg-page">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
          <Logo />
          <nav aria-label={t("nav.main")} className="hidden items-center gap-8 text-[15px] text-ink lg:flex">
            <a href="#how" className="hover:text-primary">{t("landing.nav.how")}</a>
            <a href="#domains" className="hover:text-primary">{t("landing.nav.domains")}</a>
            <a href="#features" className="hover:text-primary">{t("landing.nav.features")}</a>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            {loggedIn ? (
              <Button size="sm" to={isAdmin ? "/admin" : "/dashboard"}>{t("nav.dashboard")}</Button>
            ) : (
              <>
                <Button size="sm" variant="secondary" to="/login">{t("auth.login")}</Button>
                <Button size="sm" to="/register">{t("landing.join")}</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="bg-gradient-to-br from-primary-50 via-[#eef0fd] to-ai-50">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 md:px-6 md:py-20 lg:grid-cols-2">
            <div>
              <span className="inline-flex rounded-full border border-ai/50 bg-white/70 px-3 py-1 text-sm font-semibold text-ai">{t("landing.badge")}</span>
              <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-ink md:text-5xl">
                {t("landing.headline1")}
                <span className="block text-primary">{t("landing.headline2")}</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-ink/75">{t("landing.lead")}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" to={loggedIn ? "/documents/new" : "/register"}>
                  {loggedIn ? t("nav.newDocument") : t("landing.cta")}
                  <ArrowRight className="h-5 w-5" aria-hidden />
                </Button>
                <Button size="lg" variant="secondary" href="#how">{t("landing.seeHow")}</Button>
              </div>
              <p className="mt-5 text-sm italic text-muted">{t("landing.trust")}</p>
            </div>
            <HeroCard />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 md:px-6">
          <h2 className="text-center text-3xl font-bold">{t("landing.nav.how")}</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="rounded-2xl border border-line/70 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-4">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-lg font-bold ${s.cls}`}>{s.n}</span>
                  <h3 className="text-xl font-bold">{s.title}</h3>
                </div>
                <p className="mt-4 text-muted">{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="domains" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-6 md:px-6">
          <h2 className="text-center text-3xl font-bold">{t("landing.domains.title")}</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {domains.map((d) => (
              <div key={d.title} className={`rounded-2xl border border-line/70 border-l-[6px] bg-white p-6 shadow-sm ${d.cls}`}>
                <d.icon className="h-7 w-7" aria-hidden />
                <h3 className="mt-3 text-xl font-bold">{d.title}</h3>
                <p className="mt-2 text-ink/70">{d.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 md:px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.label} className="flex items-center justify-center gap-3 rounded-2xl border border-primary/20 bg-primary-50 px-4 py-6 text-center font-semibold text-primary">
                <f.icon className="h-5 w-5 shrink-0" aria-hidden />
                {f.label}
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
          <div className="flex flex-col items-center justify-between gap-5 rounded-3xl bg-primary px-6 py-10 text-center md:flex-row md:px-12 md:text-left">
            <p className="text-2xl font-bold text-white">{t("landing.ready")}</p>
            <Button size="lg" variant="light" to={loggedIn ? "/dashboard" : "/register"}>
              {loggedIn ? t("nav.dashboard") : t("landing.cta")}
            </Button>
          </div>
        </section>
      </main>

      <footer className="bg-ink text-white/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm md:flex-row md:items-center md:justify-between md:px-6">
          <p>{t("landing.footer")}</p>
          <div className="flex flex-wrap items-center gap-5">
            <ServerStatus />
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-white">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
