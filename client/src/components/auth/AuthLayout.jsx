import { Link } from "react-router-dom";
import { BrandMark } from "../layout/BrandMark.jsx";

export function AuthLayout({ footer, children }) {
  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="w-full border-b border-border/80 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <BrandMark />
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Minimal brand-only left column (no promotional copy) */}
            <div
              className="hidden lg:flex lg:col-span-6 items-center justify-center"
              aria-hidden="true"
            >
              <div className="relative flex h-72 w-72 items-center justify-center rounded-full border border-border/80 bg-surface bg-subtle-mesh shadow-[var(--shadow-card)]">
                <div className="flex h-48 w-48 items-center justify-center rounded-full border border-border bg-canvas/80">
                  <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-ink text-white shadow-[var(--shadow-panel)]">
                    <svg width="52" height="52" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 3L4.5 6.2V11.6C4.5 16.3 7.7 20.3 12 21.6C16.3 20.3 19.5 16.3 19.5 11.6V6.2L12 3Z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                      <circle cx="11.5" cy="11.5" r="3" stroke="#5EEAD4" strokeWidth="1.6" />
                      <path
                        d="M13.8 13.8L16 16"
                        stroke="#5EEAD4"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Auth form right column */}
            <section className="lg:col-span-6 w-full max-w-md lg:ml-auto mx-auto">
              <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-[var(--shadow-panel)]">
                {children}
              </div>
              {footer && (
                <div className="mt-4 text-center text-sm text-ink-muted">{footer}</div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
