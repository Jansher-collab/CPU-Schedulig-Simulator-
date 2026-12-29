import { NavLink } from "react-router-dom";
import { X } from "lucide-react";
import { cn } from "../../utils/cn";
import { navItems } from "./nav";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-[#050913]/60 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden",
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-border bg-[#0A1120]/95 backdrop-blur-md transition-transform duration-250 ease-out lg:translate-x-0 lg:bg-[#0A1120]/80",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Primary navigation"
      >
        <div className="flex h-[72px] items-center justify-between gap-3 px-5 border-b border-border">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/favicon.svg" alt="" className="h-9 w-9 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-[-0.01em] text-cloud truncate">CPU Scheduler</p>
              <p className="text-[11px] text-cloud-dim tracking-wide uppercase">Simulator Studio</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-cloud-muted hover:text-cloud hover:bg-white/5 transition-colors"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cloud-dim/80">
            Workspace
          </p>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path === "/"}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                        isActive
                          ? "bg-cyan-muted text-cloud border border-cyan/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
                          : "text-cloud-muted hover:text-cloud hover:bg-white/[0.04] border border-transparent"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                            isActive ? "bg-cyan/15 text-cyan" : "text-cloud-dim group-hover:text-cloud-muted"
                          )}
                        >
                          <Icon size={18} />
                        </span>
                        <span className="truncate">{item.label}</span>
                        {isActive && (
                          <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_0_3px_rgba(6,182,212,0.12)]" />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-border">
          <div className="rounded-xl border border-border bg-white/[0.02] p-4">
            <p className="text-xs font-semibold text-cloud">Workspace ready</p>
            <p className="mt-1 text-xs leading-5 text-cloud-dim">
              Simulate, compare, save, export, and learn with AI-assisted explanations.
            </p>
            <div className="mt-3 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
              <div className="h-full w-full rounded-full bg-cyan/80" />
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
