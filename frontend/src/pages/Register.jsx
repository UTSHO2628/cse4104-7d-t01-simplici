import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import AuthShell from "../components/AuthShell.jsx";
import { Button } from "../components/ui/Button.jsx";
import { Checkbox, PasswordField, TextField } from "../components/ui/Form.jsx";
import { Alert } from "../components/ui/Feedback.jsx";
import { LIMITS, passwordStrength, serverFieldErrors, validateRegister } from "../utils/validation.js";

const strengthStyle = [
  { width: "0%", bar: "bg-transparent", text: "" },
  { width: "33%", bar: "bg-danger", text: "text-danger" },
  { width: "66%", bar: "bg-warning", text: "text-warning" },
  { width: "100%", bar: "bg-success", text: "text-success" },
];

function StrengthMeter({ password }) {
  const { t } = useI18n();
  const score = passwordStrength(password);
  const style = strengthStyle[score];
  return (
    <div className="mt-2 flex items-center gap-3" aria-live="polite">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
        <div className={`h-full rounded-full transition-all ${style.bar}`} style={{ width: style.width }} />
      </div>
      <span className={`w-16 text-right text-xs font-semibold ${style.text}`}>{score ? t(`strength.${score}`) : ""}</span>
    </div>
  );
}

export default function Register() {
  const { t, errorText } = useI18n();
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle(t("auth.register"));

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", consent: false });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((x) => ({ ...x, [field]: undefined }));
  };
  // A field is checked as soon as the user leaves it.
  const check = (field) => () => {
    const found = validateRegister(form);
    if (found[field]) setErrors((x) => ({ ...x, [field]: found[field] }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const found = validateRegister(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password }); // API-01, then API-02
      toast.success(t("auth.registered"));
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err.code === "EMAIL_EXISTS") setErrors({ email: "errors.EMAIL_EXISTS" });
      else if (err.code === "VALIDATION_ERROR" && err.details.length) {
        // Server messages are already text: they are marked with "!" so they are not translated again.
        const fromServer = serverFieldErrors(err);
        setErrors(Object.fromEntries(Object.entries(fromServer).map(([k, v]) => [k, `!${v}`])));
      }
      else setFormError(errorText(err));
      setSubmitting(false);
    }
  };

  // Client errors are i18n keys; server errors start with "!".
  const msg = (field) => errors[field] && (errors[field].startsWith("!") ? errors[field].slice(1) : t(errors[field]));

  return (
    <AuthShell heading={t("auth.registerHeading")}>
      <div className="w-full max-w-lg rounded-2xl border border-line/70 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-bold">{t("auth.createAccount")}</h1>
        <p className="mt-1 text-muted">{t("auth.registerSubtitle")}</p>
        <form noValidate onSubmit={onSubmit} className="mt-6 space-y-5">
          <TextField
            label={t("field.fullName")}
            autoComplete="name"
            placeholder="Rahim Uddin"
            maxLength={LIMITS.nameMax}
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            onBlur={check("name")}
            error={msg("name")}
            required
          />
          <TextField
            label={t("field.email")}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            onBlur={check("email")}
            error={msg("email")}
            required
          />
          <div>
            <PasswordField
              label={t("field.password")}
              autoComplete="new-password"
              placeholder={t("field.newPasswordPlaceholder")}
              maxLength={LIMITS.passwordMax}
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              onBlur={check("password")}
              error={msg("password")}
              hint={t("field.passwordHint")}
              required
            />
            <StrengthMeter password={form.password} />
          </div>
          <PasswordField
            label={t("field.confirmPassword")}
            autoComplete="new-password"
            placeholder={t("field.confirmPlaceholder")}
            maxLength={LIMITS.passwordMax}
            value={form.confirm}
            onChange={(e) => update("confirm", e.target.value)}
            onBlur={check("confirm")}
            error={msg("confirm")}
            required
          />
          <Checkbox label={t("auth.consent")} checked={form.consent} onChange={(v) => update("consent", v)} error={msg("consent")} />
          {formError && <Alert tone="danger">{formError}</Alert>}
          <Button type="submit" size="lg" className="w-full" loading={submitting}>
            {submitting ? t("auth.creating") : t("auth.createAccount")}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-ink/80">
          {t("auth.haveAccount")}{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            {t("auth.login")}
          </Link>
        </p>
        <p className="mt-6 text-center text-xs italic text-muted">{t("common.sampleOnly")}</p>
      </div>
    </AuthShell>
  );
}
