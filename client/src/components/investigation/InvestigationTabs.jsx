import { Link, useLocation } from "react-router-dom";
import { FileSearch, Network, ScrollText } from "lucide-react";
import { cn } from "../../lib/cn.js";

export function InvestigationTabs({ id, className }) {
  const { pathname } = useLocation();
  const tabs = [
    { label: "Overview Report", to: `/investigations/${id}`, icon: ScrollText, exact: true },
    { label: "Evidence Trail", to: `/investigations/${id}/evidence`, icon: FileSearch },
    { label: "Trust Graph", to: `/investigations/${id}/graph`, icon: Network },
  ];

  return (
    <nav
      aria-label="Investigation views"
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-surface p-1",
        className
      )}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = tab.exact
          ? pathname === tab.to
          : pathname.startsWith(tab.to);
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              active
                ? "bg-ink text-white"
                : "text-ink-secondary hover:bg-surface-subtle hover:text-ink"
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
