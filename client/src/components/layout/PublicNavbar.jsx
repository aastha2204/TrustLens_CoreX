import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, ArrowRight } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { Button } from "../ui/Button.jsx";
import { BrandMark } from "./BrandMark.jsx";

const DEFAULT_LINKS = [
  { label: "How it works", to: "/#how-it-works" },
  { label: "Capabilities", to: "/#features" },
  { label: "Privacy", to: "/#privacy" },
  { label: "Safety Guide", to: "/safety-guide" },
];

export function PublicNavbar({
  links = DEFAULT_LINKS,
  user = null,
  onNavigate = null,
  className,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderLink = (item, mobile = false) => {
    const isHash = item.to.startsWith("#") || item.to.startsWith("/#");
    const cls = cn(
      "text-sm font-medium text-ink-secondary hover:text-ink transition-colors",
      mobile && "block py-2.5 border-b border-border last:border-b-0"
    );

    if (isHash) {
      return (
        <a
          key={item.label}
          href={item.to}
          className={cls}
          onClick={() => setMobileOpen(false)}
        >
          {item.label}
        </a>
      );
    }

    return (
      <Link
        key={item.label}
        to={item.to}
        className={cls}
        onClick={(e) => {
          setMobileOpen(false);
          if (onNavigate) onNavigate(e, item);
        }}
      >
        {item.label}
      </Link>
    );
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b border-border/80 bg-canvas/90 backdrop-blur-md",
        className
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0 focus-visible:outline-none">
          <BrandMark />
        </Link>

        {/* Desktop links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7"
        >
          {links.map((item) => renderLink(item))}
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <Link to="/dashboard">
              <Button
                variant="ink"
                size="sm"
                pill
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Open Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to="/register">
                <Button
                  variant="ink"
                  size="sm"
                  pill
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-ink hover:bg-surface-subtle"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-surface px-4 pb-4 pt-2 shadow-[var(--shadow-panel)]">
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((item) => renderLink(item, true))}
          </nav>
          <div className="mt-4 flex flex-col gap-2">
            {user ? (
              <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                <Button
                  variant="ink"
                  size="md"
                  className="w-full"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" size="md" className="w-full">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button
                    variant="ink"
                    size="md"
                    className="w-full"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Get started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
