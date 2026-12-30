import { cn } from "../../lib/cn.js";

const PADDING_STYLES = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export function Card({
  variant = "default",
  padding = "none",
  interactive = false,
  className,
  children,
  ...props
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border transition-colors duration-150",
        variant === "default" && "bg-surface border-border shadow-[var(--shadow-card)]",
        variant === "subtle" && "bg-surface-subtle border-border",
        variant === "elevated" && "bg-surface border-border shadow-[var(--shadow-panel)]",
        variant === "ink" && "bg-ink text-white border-ink",
        interactive && "hover:border-border-strong",
        PADDING_STYLES[padding] || "",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 px-5 pt-5 pb-3 sm:px-6 sm:pt-6",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({ as: Tag = "h3", className, children, ...props }) {
  return (
    <Tag
      className={cn("text-[15px] font-semibold tracking-tight text-ink", className)}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function CardDescription({ className, children, ...props }) {
  return (
    <p className={cn("text-sm text-ink-muted leading-relaxed", className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }) {
  return (
    <div className={cn("px-5 pb-5 sm:px-6 sm:pb-6", className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6 border-t border-border bg-surface-subtle/50 rounded-b-2xl",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
