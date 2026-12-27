import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-colors select-none disabled:cursor-not-allowed disabled:opacity-60";

const variants = {
  primary: "bg-primary text-white hover:bg-primary-dark active:bg-primary-dark",
  secondary: "border border-primary bg-white text-primary hover:bg-primary-50",
  neutral: "border border-line bg-white text-ink hover:bg-surface",
  ghost: "text-primary hover:bg-primary-50",
  danger: "bg-danger text-white hover:bg-[#991b1b]",
  dangerOutline: "border border-danger bg-white text-danger hover:bg-danger-50",
  light: "bg-white text-primary hover:bg-primary-50",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  to,
  href,
  type = "button",
  className = "",
  disabled,
  children,
  ...rest
}) {
  const cls = `${base} ${variants[variant]} ${sizes[size]} ${className}`;
  const content = (
    <>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={cls} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
}
