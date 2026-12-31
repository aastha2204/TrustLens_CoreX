import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  LayoutDashboard,
  SearchCheck,
  History,
  FileCheck2,
  ShieldAlert,
  User,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { cn } from "../../lib/cn.js";
import { BrandMark } from "./BrandMark.jsx";

const DEFAULT_NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
      { label: "New Investigation", to: "/investigate", icon: SearchCheck },
      { label: "History", to: "/history", icon: History },
      { label: "Trust Receipts", to: "/receipts", icon: FileCheck2 },
    ],
  },
  {
    label: "Resources",
    items: [
      { label: "Safety Guide", to: "/safety-guide", icon: ShieldAlert },
      { label: "Profile & Settings", to: "/settings", icon: User },
    ],
  },
];

export function AppShell({
  title = "Workspace",
  subtitle = null,
  headerActions = null,
  navGroups = DEFAULT_NAV_GROUPS,
  user = null,
  onLogout = null,
  footerSlot = null,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface border-r border-border">
      <div className="flex h-16 items-center justify-between px-5 border-b border-border">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandMark showTagline />
        </Link>
        <button
          type="button"
          className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-2.5 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-subtle">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-brand-soft text-brand-strong"
                        : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                    )
                  }
                >
                  {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className="ml-auto font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-muted text-ink-muted">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-4 space-y-3">
        {footerSlot}
        {user ? (
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/settings"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 hover:bg-surface-subtle transition-colors"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white uppercase">
                {(user.name || user.email || "U").slice(0, 1)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-ink">
                  {user.name || "Account"}
                </span>
                <span className="block truncate text-[11px] text-ink-muted">
                  {user.email}
                </span>
              </span>
            </Link>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-risk-high-bg hover:text-risk-high transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-lg bg-surface-subtle border border-border px-3 py-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
              Session
            </p>
            <p className="text-xs text-ink-muted mt-0.5">
              Not signed in
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile overlay drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-canvas/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink hover:bg-surface-subtle"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-semibold tracking-tight text-ink">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block truncate text-xs text-ink-muted">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-6xl w-full mx-auto">
          {user?.isDemo && (
            <div
              role="status"
              className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-2 text-xs text-amber-950 shadow-xs"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                <strong>Demo Mode</strong> — Data may not persist
              </span>
              <span className="text-[11px] text-amber-800">
                Sample cases are labeled. New text &amp; URL checks run live.
              </span>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
