import { cn } from "../../lib/cn.js";

export function BrandMark({ showTagline = false, className }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-white shrink-0">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 3L4.5 6.2V11.6C4.5 16.3 7.7 20.3 12 21.6C16.3 20.3 19.5 16.3 19.5 11.6V6.2L12 3Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="11.5" cy="11.5" r="3" stroke="#5EEAD4" strokeWidth="1.7" />
          <path
            d="M13.8 13.8L16 16"
            stroke="#5EEAD4"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-semibold tracking-tight text-ink">
          Trust<span className="text-brand">Lens</span>
        </span>
        {showTagline && (
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            Evidence first
          </span>
        )}
      </span>
    </span>
  );
}
