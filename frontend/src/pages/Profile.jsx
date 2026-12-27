import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { usersApi } from "../api/services.js";
import { LIMITS, validateName, validatePasswordChange } from "../utils/validation.js";
import { formatDate } from "../utils/format.js";
import { Button } from "../components/ui/Button.jsx";
import { PasswordField, Segmented, TextField } from "../components/ui/Form.jsx";
import { Card, PageHeader } from "../components/ui/Feedback.jsx";
import { ConfirmDialog } from "../components/ui/ConfirmDialog.jsx";
import { Avatar } from "../components/AppChrome.jsx";

function CardTitle({ children, tone }) {
  return <h2 className={`text-lg font-bold ${tone === "danger" ? "text-danger" : ""}`}>{children}</h2>;
}

// API-05: name
function ProfileCard() {
  const { t, errorText, lang } = useI18n();
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const unchanged = name.trim() === user.name;

  const onSubmit = async (e) => {
    e.preventDefault();
    const problem = validateName(name);
    setError(problem);
    if (problem || unchanged) return;
    setSaving(true);
    try {
      const updated = await usersApi.update({ name: name.trim() });
      updateUser({ name: updated.name });
      setName(updated.name);
      toast.success(t("profile.saved"));
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <form noValidate onSubmit={onSubmit} className="flex h-full flex-col gap-5">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} className="h-14 w-14 text-lg" />
          <div className="min-w-0">
            <CardTitle>{t("profile.profile")}</CardTitle>
            <p className="text-sm text-muted">
              {t(`role.${user.role}`)} · {t("profile.memberSince", { date: formatDate(user.created_at, lang) })}
            </p>
          </div>
        </div>
        <TextField
          label={t("field.fullName")}
          value={name}
          maxLength={LIMITS.nameMax}
          autoComplete="name"
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          error={error && t(error)}
        />
        <TextField label={t("profile.emailFixed")} value={user.email} disabled readOnly />
        <div className="mt-auto flex justify-end">
          <Button type="submit" loading={saving} disabled={unchanged} className="min-w-32">{t("common.save")}</Button>
        </div>
      </form>
    </Card>
  );
}

// API-05: preferred output language and default reading level
function PreferencesCard() {
  const { t, errorText } = useI18n();
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [prefs, setPrefs] = useState({ preferred_language: user.preferred_language, default_level: user.default_level });
  const [saving, setSaving] = useState(false);
  const unchanged = prefs.preferred_language === user.preferred_language && prefs.default_level === user.default_level;

  const onSave = async () => {
    setSaving(true);
    try {
      const updated = await usersApi.update(prefs);
      updateUser({ preferred_language: updated.preferred_language, default_level: updated.default_level });
      toast.success(t("profile.prefsSaved"));
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="flex flex-col gap-6 p-6">
      <CardTitle>{t("profile.preferences")}</CardTitle>
      <div>
        <p className="mb-2 text-sm font-semibold">{t("profile.preferredLanguage")}</p>
        <Segmented
          label={t("profile.preferredLanguage")}
          value={prefs.preferred_language}
          onChange={(v) => setPrefs((p) => ({ ...p, preferred_language: v }))}
          options={[
            { value: "bn", label: t("language.bn") },
            { value: "en", label: t("language.en") },
          ]}
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">{t("profile.defaultLevel")}</p>
        <Segmented
          label={t("profile.defaultLevel")}
          value={prefs.default_level}
          onChange={(v) => setPrefs((p) => ({ ...p, default_level: v }))}
          options={[
            { value: "beginner", label: t("level.beginner") },
            { value: "university", label: t("level.university") },
          ]}
        />
      </div>
      <p className="text-sm text-muted">{t("profile.prefsHint")}</p>
      <div className="mt-auto flex justify-end">
        <Button onClick={onSave} loading={saving} disabled={unchanged} className="min-w-32">{t("common.save")}</Button>
      </div>
    </Card>
  );
}

// API-06: change password
function PasswordCard() {
  const { t, errorText } = useI18n();
  const toast = useToast();
  const empty = { current: "", next: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((x) => ({ ...x, [field]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validatePasswordChange(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await usersApi.changePassword({ current_password: form.current, new_password: form.next });
      setForm(empty);
      toast.success(t("profile.passwordChanged"));
    } catch (err) {
      if (err.code === "WRONG_CURRENT_PASSWORD") setErrors({ current: "errors.WRONG_CURRENT_PASSWORD" });
      else toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <CardTitle>{t("profile.changePassword")}</CardTitle>
        <PasswordField label={t("field.currentPassword")} autoComplete="current-password" value={form.current} onChange={set("current")} error={errors.current && t(errors.current)} />
        <PasswordField
          label={t("field.newPassword")}
          autoComplete="new-password"
          placeholder={t("field.newPasswordPlaceholder")}
          maxLength={LIMITS.passwordMax}
          value={form.next}
          onChange={set("next")}
          error={errors.next && t(errors.next)}
        />
        <PasswordField label={t("field.confirmPassword")} autoComplete="new-password" maxLength={LIMITS.passwordMax} value={form.confirm} onChange={set("confirm")} error={errors.confirm && t(errors.confirm)} />
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>{t("profile.updatePassword")}</Button>
        </div>
      </form>
    </Card>
  );
}

// API-07: delete the account and all of its data
function DangerCard() {
  const { t, errorText } = useI18n();
  const { user, clearSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const isAdmin = user.role === "admin";

  const onConfirm = async () => {
    if (!password) return setError(t("validation.passwordRequired"));
    setDeleting(true);
    try {
      await usersApi.remove(password);
      clearSession();
      toast.success(t("profile.accountDeleted"));
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorText(err));
      setDeleting(false);
    }
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border-2 border-dashed border-danger/60 bg-danger-50 p-6">
      <CardTitle tone="danger">{t("profile.dangerZone")}</CardTitle>
      <div>
        <p className="font-semibold">{t("profile.deleteAccount")}</p>
        <p className="mt-1 text-sm text-ink/75">{t("profile.deleteText")}</p>
      </div>
      <div className="mt-auto flex flex-col items-end gap-2">
        <Button variant="dangerOutline" disabled={isAdmin} onClick={() => setOpen(true)}>{t("profile.deleteButton")}</Button>
        <p className="text-xs italic text-muted">{isAdmin ? t("profile.adminCannotDelete") : t("profile.deleteConfirmNote")}</p>
      </div>
      <ConfirmDialog
        open={open}
        title={t("profile.deleteTitle")}
        message={t("profile.deleteDialogText")}
        confirmLabel={t("profile.deleteButton")}
        loading={deleting}
        onConfirm={onConfirm}
        onCancel={() => {
          setOpen(false);
          setPassword("");
          setError(null);
        }}
      >
        <PasswordField
          label={t("field.password")}
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
          }}
          error={error}
        />
      </ConfirmDialog>
    </section>
  );
}

export default function Profile() {
  const { t } = useI18n();
  useDocumentTitle(t("profile.title"));
  return (
    <>
      <PageHeader title={t("profile.title")} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileCard />
        <PreferencesCard />
        <PasswordCard />
        <DangerCard />
      </div>
    </>
  );
}
