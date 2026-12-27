import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import AuthShell from "../components/AuthShell.jsx";
import { Button } from "../components/ui/Button.jsx";
import { PasswordField, TextField } from "../components/ui/Form.jsx";
import { Alert } from "../components/ui/Feedback.jsx";
import { validateLogin } from "../utils/validation.js";
import { homeAfterLogin } from "../routes/guards.jsx";

export default function Login() {
  const { t, errorText } = useI18n();
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  useDocumentTitle(t("auth.login"));

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((x) => ({ ...x, [field]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const found = validateLogin(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const me = await login(form.email.trim(), form.password); // API-02, then API-04
      toast.success(t("auth.welcomeBack", { name: me.name.split(" ")[0] }));
      navigate(homeAfterLogin(location.state, me.role === "admin"), { replace: true });
    } catch (err) {
      setFormError(errorText(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell heading={t("auth.welcomeHeading")}>
      <div className="w-full max-w-md rounded-2xl border border-line/70 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-bold">{t("auth.login")}</h1>
        <p className="mt-1 text-muted">{t("auth.loginSubtitle")}</p>
        <form noValidate onSubmit={onSubmit} className="mt-6 space-y-5">
          <TextField
            label={t("field.email")}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={set("email")}
            error={errors.email && t(errors.email)}
            autoFocus
          />
          <PasswordField
            label={t("field.password")}
            autoComplete="current-password"
            placeholder={t("field.passwordPlaceholder")}
            value={form.password}
            onChange={set("password")}
            error={errors.password && t(errors.password)}
          />
          {formError && <Alert tone="danger">{formError}</Alert>}
          <Button type="submit" size="lg" className="w-full" loading={submitting}>
            {submitting ? t("auth.loggingIn") : t("auth.login")}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-ink/80">
          {t("auth.noAccount")}{" "}
          <Link to="/register" state={location.state} className="font-semibold text-primary hover:underline">
            {t("auth.register")}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
