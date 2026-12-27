import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FileText, GraduationCap, Image, ScrollText, Stethoscope, UploadCloud, X } from "lucide-react";
import { useI18n, useDocumentTitle } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { documentsApi } from "../api/services.js";
import { pendingFile } from "../utils/pendingFile.js";
import { fileKind, LIMITS, validateDocumentForm, validateFile } from "../utils/validation.js";
import { formatBytes, formatNumber } from "../utils/format.js";
import { Button } from "../components/ui/Button.jsx";
import { Segmented, TextArea, TextField } from "../components/ui/Form.jsx";
import { Alert } from "../components/ui/Feedback.jsx";

const DOMAIN_OPTIONS = [
  { value: "academic", icon: GraduationCap, color: "text-academic" },
  { value: "medical", icon: Stethoscope, color: "text-medical" },
  { value: "policy", icon: ScrollText, color: "text-policy" },
];

function Steps({ current }) {
  const { t } = useI18n();
  const steps = [t("newDoc.step1"), t("newDoc.step2"), t("newDoc.step3")];
  return (
    <ol className="mb-6 flex flex-wrap gap-2" aria-label={t("newDoc.progress")}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
              done || active ? "border-primary bg-primary text-white" : "border-primary/60 bg-white text-primary"
            }`}
          >
            {i + 1} {label}
          </li>
        );
      })}
    </ol>
  );
}

export default function NewDocument() {
  const { t, errorText, lang } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const inputRef = useRef(null);
  useDocumentTitle(t("nav.newDocument"));

  const [mode, setMode] = useState(params.get("mode") === "text" ? "text" : "file");
  const [file, setFile] = useState(null);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState("");
  const [language, setLanguage] = useState(user?.preferred_language || "bn");
  const [level, setLevel] = useState(user?.default_level || "beginner");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(null);

  // A file dropped on the dashboard arrives here.
  useEffect(() => {
    const dropped = pendingFile.take();
    if (dropped) chooseFile(dropped);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chooseFile = (f) => {
    if (!f) return;
    setFile(f);
    setFormError("");
    setErrors((e) => ({ ...e, file: validateFile(f) || undefined }));
  };

  const hasInput = mode === "file" ? Boolean(file) : text.trim().length > 0;
  const step = progress !== null ? 2 : hasInput && domain ? 1 : 0;

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const found = validateDocumentForm({ mode, file, text, title, domain });
    setErrors(found);
    if (Object.keys(found).length) {
      // Move to the first field with an error after React has shown the messages.
      setTimeout(() => {
        const el = document.querySelector("[aria-invalid='true'], [data-error='true']");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus?.({ preventScroll: true });
      }, 0);
      return;
    }

    setProgress(0);
    try {
      // API-08: multipart upload for a file, JSON for pasted text
      const doc = await documentsApi.create(
        { file: mode === "file" ? file : null, text: mode === "text" ? text : null, title: title.trim(), domain },
        setProgress,
      );
      toast.success(t("newDoc.uploaded"));
      navigate(`/documents/${doc.id}`, { state: { language, level, justUploaded: true } });
    } catch (err) {
      setProgress(null);
      if (["UNSUPPORTED_FILE_TYPE", "FILE_TOO_LARGE", "INVALID_FILE"].includes(err.code)) {
        setErrors((x) => ({ ...x, file: `!${errorText(err)}` }));
      } else {
        setFormError(errorText(err));
      }
    }
  };

  const msg = (field) => errors[field] && (errors[field].startsWith("!") ? errors[field].slice(1) : t(errors[field], { mb: LIMITS.fileMaxMb, max: formatNumber(LIMITS.textMax, lang), min: LIMITS.textMin }));
  const kind = fileKind(file);
  const FileIcon = kind === "image" ? Image : FileText;

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold tracking-tight md:text-3xl">{t("nav.newDocument")}</h1>
      <Steps current={step} />

      <form noValidate onSubmit={onSubmit} className="space-y-8">
        <Segmented
          label={t("newDoc.inputMode")}
          value={mode}
          onChange={(v) => {
            setMode(v);
            setErrors({});
          }}
          options={[
            { value: "file", label: t("newDoc.uploadFile") },
            { value: "text", label: t("newDoc.pasteText") },
          ]}
        />

        {mode === "file" ? (
          <div>
            <div
              data-error={errors.file ? "true" : undefined}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                chooseFile(e.dataTransfer.files?.[0]);
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                errors.file ? "border-danger bg-danger-50" : dragging ? "border-primary bg-primary-100" : "border-primary/60 bg-primary-50"
              }`}
            >
              <UploadCloud className="h-9 w-9 text-primary" aria-hidden />
              <p className="mt-3 text-lg font-semibold">{t("newDoc.dragHere")}</p>
              <p className="my-2 text-sm text-muted">{t("newDoc.or")}</p>
              <Button variant="secondary" onClick={() => inputRef.current?.click()}>{t("newDoc.browse")}</Button>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  chooseFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <p className="mt-2 text-sm italic text-muted">{t("newDoc.limits", { mb: LIMITS.fileMaxMb, pages: 50 })}</p>
            {file && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3">
                <FileIcon className="h-6 w-6 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{file.name}</p>
                  <p className="text-xs text-muted">{formatBytes(file.size)}{kind ? ` · ${t(`type.${kind}`)}` : ""}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setErrors((x) => ({ ...x, file: undefined }));
                  }}
                  className="rounded-lg p-2 text-muted hover:bg-surface hover:text-ink"
                  aria-label={t("newDoc.removeFile")}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            {errors.file && (
              <p role="alert" className="mt-2 text-sm font-medium text-danger">{msg("file")}</p>
            )}
          </div>
        ) : (
          <TextArea
            label={t("newDoc.textLabel")}
            placeholder={t("newDoc.textPlaceholder")}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (errors.text) setErrors((x) => ({ ...x, text: undefined }));
            }}
            error={msg("text")}
            hint={t("newDoc.textHint")}
            extra={
              <span className={`text-xs ${text.length > LIMITS.textMax ? "font-semibold text-danger" : "text-muted"}`}>
                {formatNumber(text.length, lang)} / {formatNumber(LIMITS.textMax, lang)}
              </span>
            }
            required
          />
        )}

        <TextField
          label={t("newDoc.titleLabel")}
          placeholder={t("newDoc.titlePlaceholder")}
          value={title}
          maxLength={LIMITS.titleMax + 1}
          onChange={(e) => setTitle(e.target.value)}
          error={msg("title")}
          hint={t("newDoc.titleHint")}
        />

        <fieldset>
          <legend className="mb-3 text-lg font-bold">
            {t("newDoc.docType")} <span className="text-danger">*</span>
          </legend>
          <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-invalid={errors.domain ? true : undefined} data-error={errors.domain ? "true" : undefined}>
            {DOMAIN_OPTIONS.map(({ value, icon: Icon, color }) => {
              const active = domain === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 bg-white p-4 transition-colors ${
                    active ? "border-primary bg-primary-50" : errors.domain ? "border-danger/60" : "border-line/70 hover:border-primary/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="domain"
                    value={value}
                    checked={active}
                    onChange={() => {
                      setDomain(value);
                      setErrors((x) => ({ ...x, domain: undefined }));
                    }}
                    className="h-5 w-5 shrink-0 accent-primary"
                  />
                  <Icon className={`h-6 w-6 shrink-0 ${color}`} aria-hidden />
                  <span>
                    <span className="block font-semibold">{t(`domain.${value}`)}</span>
                    <span className="block text-sm text-muted">{t(`newDoc.domainHint.${value}`)}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.domain && <p role="alert" className="mt-2 text-sm font-medium text-danger">{msg("domain")}</p>}
        </fieldset>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-lg font-bold">{t("newDoc.outputLanguage")}</p>
            <Segmented
              label={t("newDoc.outputLanguage")}
              value={language}
              onChange={setLanguage}
              options={[
                { value: "bn", label: t("language.bn") },
                { value: "en", label: t("language.en") },
              ]}
            />
          </div>
          <div>
            <p className="mb-2 text-lg font-bold">{t("newDoc.readingLevel")}</p>
            <Segmented
              label={t("newDoc.readingLevel")}
              value={level}
              onChange={setLevel}
              options={[
                { value: "beginner", label: t("level.beginner") },
                { value: "university", label: t("level.university") },
              ]}
            />
          </div>
        </div>

        <Alert tone="info">{t("newDoc.privacy")}</Alert>
        {formError && <Alert tone="danger">{formError}</Alert>}

        {progress !== null && (
          <div aria-live="polite">
            <div className="mb-1 flex justify-between text-sm font-medium">
              <span>{t("newDoc.uploading")}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="neutral" size="lg" to="/dashboard">{t("common.cancel")}</Button>
          <Button type="submit" size="lg" loading={progress !== null} className="sm:min-w-56">
            {t("newDoc.submit")}
          </Button>
        </div>
      </form>
    </>
  );
}
