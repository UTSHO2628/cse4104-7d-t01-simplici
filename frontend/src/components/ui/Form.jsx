import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { useI18n } from "../../context/LanguageContext.jsx";

export const inputClass = (error) =>
  `block w-full rounded-lg border bg-white px-3.5 text-[15px] text-ink placeholder:text-muted/70 outline-none transition ` +
  `focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:bg-surface disabled:text-muted ` +
  (error ? "border-danger focus:border-danger focus:ring-danger/15" : "border-line");

// Label, control, hint and error message, linked for screen readers.
export function Field({ id, label, error, hint, required, extra, children }) {
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span>
            <label htmlFor={id} className="text-sm font-semibold text-ink">
              {label}
            </label>
            {required && (
              <span className="text-sm font-semibold text-danger" aria-hidden>
                {" "}*
              </span>
            )}
          </span>
          {extra}
        </div>
      )}
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1.5 text-sm text-danger">
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function TextField({ label, error, hint, required, id: givenId, className = "", extra, ...props }) {
  const autoId = useId();
  const id = givenId || autoId;
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required} extra={extra}>
      <input
        id={id}
        className={`${inputClass(error)} h-11 ${className}`}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(id, error, hint)}
        {...props}
      />
    </Field>
  );
}

export function PasswordField({ label, error, hint, required, id: givenId, ...props }) {
  const { t } = useI18n();
  const autoId = useId();
  const id = givenId || autoId;
  const [visible, setVisible] = useState(false);
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={`${inputClass(error)} h-11 pr-20`}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy(id, error, hint)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-primary hover:text-primary-dark"
        >
          {visible ? t("common.hide") : t("common.show")}
        </button>
      </div>
    </Field>
  );
}

export function TextArea({ label, error, hint, required, id: givenId, className = "", extra, ...props }) {
  const autoId = useId();
  const id = givenId || autoId;
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required} extra={extra}>
      <textarea
        id={id}
        className={`${inputClass(error)} min-h-48 py-3 leading-relaxed ${className}`}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(id, error, hint)}
        {...props}
      />
    </Field>
  );
}

export function SelectField({ label, id: givenId, options, className = "", ...props }) {
  const autoId = useId();
  const id = givenId || autoId;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
      )}
      <select id={id} className={`${inputClass(false)} h-11 pr-9`} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// A row of buttons that behaves like a radio group (wireframes: language and reading level toggles).
export function Segmented({ label, value, onChange, options, size = "md", className = "" }) {
  const onKeyDown = (e) => {
    const index = options.findIndex((o) => o.value === value);
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(options[(index + 1) % options.length].value);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(options[(index - 1 + options.length) % options.length].value);
    }
  };
  const pad = size === "sm" ? "h-8 px-3 text-xs" : "h-11 px-6 text-sm";
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={`inline-flex overflow-hidden rounded-lg border border-primary bg-white ${className}`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`${pad} font-semibold transition-colors ${active ? "bg-primary text-white" : "text-primary hover:bg-primary-50"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Checkbox({ id: givenId, label, error, checked, onChange }) {
  const autoId = useId();
  const id = givenId || autoId;
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-ink">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-line accent-primary"
        />
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1.5 text-sm text-danger">
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
