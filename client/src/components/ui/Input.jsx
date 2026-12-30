import { forwardRef, useId } from "react";
import { cn } from "../../lib/cn.js";

function FieldWrapper({ id, label, hint, error, optional, className, children }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={id}
            className="text-xs font-medium text-ink-secondary tracking-tight"
          >
            {label}
          </label>
          {optional && (
            <span className="text-[11px] text-ink-subtle font-normal">Optional</span>
          )}
        </div>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-xs text-risk-high leading-snug">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-ink-muted leading-snug">{hint}</p>
      )}
    </div>
  );
}

const CONTROL_BASE =
  "w-full rounded-xl border bg-surface text-sm text-ink placeholder:text-ink-subtle transition-colors duration-150 " +
  "focus:outline-none focus:border-brand focus:shadow-[var(--shadow-focus)] disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed";

export const Input = forwardRef(function Input(
  {
    id: providedId,
    label,
    hint,
    error,
    optional = false,
    leftIcon = null,
    rightAddon = null,
    mono = false,
    wrapperClassName,
    className,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <FieldWrapper
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={wrapperClassName}
    >
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3 text-ink-subtle inline-flex"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          className={cn(
            CONTROL_BASE,
            "h-10 px-3.5",
            leftIcon && "pl-9",
            rightAddon && "pr-16",
            mono && "font-mono text-[13px]",
            error ? "border-risk-high focus:border-risk-high" : "border-border-strong",
            className
          )}
          {...props}
        />
        {rightAddon && (
          <span className="absolute right-2 inline-flex items-center">{rightAddon}</span>
        )}
      </div>
    </FieldWrapper>
  );
});

export const Textarea = forwardRef(function Textarea(
  {
    id: providedId,
    label,
    hint,
    error,
    optional = false,
    mono = false,
    rows = 4,
    wrapperClassName,
    className,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <FieldWrapper
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={wrapperClassName}
    >
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={cn(
          CONTROL_BASE,
          "p-3.5 leading-relaxed resize-y min-h-[104px]",
          mono && "font-mono text-[13px]",
          error ? "border-risk-high focus:border-risk-high" : "border-border-strong",
          className
        )}
        {...props}
      />
    </FieldWrapper>
  );
});

export const Select = forwardRef(function Select(
  {
    id: providedId,
    label,
    hint,
    error,
    optional = false,
    wrapperClassName,
    className,
    children,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <FieldWrapper
      id={id}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={wrapperClassName}
    >
      <select
        ref={ref}
        id={id}
        aria-invalid={Boolean(error)}
        className={cn(
          CONTROL_BASE,
          "h-10 px-3",
          error ? "border-risk-high focus:border-risk-high" : "border-border-strong",
          className
        )}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
});
