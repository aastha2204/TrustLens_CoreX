import { cn } from "../../lib/cn.js";

const VARIANT_STYLES = {
  neutral: "bg-surface-subtle text-ink-secondary border-border",
  outline: "bg-surface text-ink-secondary border-border-strong",
  brand: "bg-brand-soft text-brand-strong border-brand-border",
  ink: "bg-ink text-white border-ink",

  // Risk levels
  low: "bg-risk-low-bg text-risk-low border-risk-low-border",
  moderate: "bg-risk-moderate-bg text-risk-moderate border-risk-moderate-border",
  high: "bg-risk-high-bg text-risk-high border-risk-high-border",
  critical: "bg-risk-critical-bg text-risk-critical border-risk-critical-border",

  // Evidence origin badges (distinguishing fact vs external source vs AI inference)
  observed: "bg-surface-subtle text-ink border-border-strong",
  external: "bg-evidence-bg text-evidence border-evidence-border",
  inference: "bg-inference-bg text-inference border-inference-border",
};

const DOT_COLORS = {
  neutral: "bg-ink-subtle",
  brand: "bg-brand",
  low: "bg-risk-low",
  moderate: "bg-risk-moderate",
  high: "bg-risk-high",
  critical: "bg-risk-critical",
  observed: "bg-ink",
  external: "bg-evidence",
  inference: "bg-inference",
};

export function Badge({
  variant = "neutral",
  size = "sm",
  mono = false,
  dot = false,
  icon = null,
  className,
  children,
  ...props
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border rounded-full font-medium whitespace-nowrap",
        size === "xs" ? "px-2 py-0.5 text-[11px] leading-4" : "px-2.5 py-0.5 text-xs leading-5",
        mono && "font-mono tracking-tight",
        VARIANT_STYLES[variant] || VARIANT_STYLES.neutral,
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full shrink-0",
            DOT_COLORS[variant] || DOT_COLORS.neutral
          )}
          aria-hidden="true"
        />
      )}
      {icon && <span className="shrink-0 inline-flex">{icon}</span>}
      {children}
    </span>
  );
}
