import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/cn.js";

const VARIANT_STYLES = {
  primary:
    "bg-brand text-white hover:bg-brand-hover border border-transparent shadow-xs",
  ink:
    "bg-ink text-white hover:bg-ink-secondary border border-transparent shadow-xs",
  secondary:
    "bg-surface text-ink border border-border-strong hover:bg-surface-subtle hover:border-ink-subtle/60",
  ghost:
    "bg-transparent text-ink-secondary border border-transparent hover:bg-surface-subtle hover:text-ink",
  danger:
    "bg-risk-high text-white hover:bg-risk-critical border border-transparent shadow-xs",
  "danger-soft":
    "bg-risk-high-bg text-risk-high border border-risk-high-border hover:bg-risk-high-border/40",
};

const SIZE_STYLES = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-lg",
  lg: "h-11 px-5 text-sm gap-2 rounded-xl",
};

export const Button = forwardRef(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    pill = false,
    disabled = false,
    leftIcon = null,
    rightIcon = null,
    className,
    type = "button",
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-colors duration-150 select-none whitespace-nowrap",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        VARIANT_STYLES[variant] || VARIANT_STYLES.primary,
        SIZE_STYLES[size] || SIZE_STYLES.md,
        pill && "rounded-full",
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && (
        <span className="shrink-0 inline-flex">{rightIcon}</span>
      )}
    </button>
  );
});
