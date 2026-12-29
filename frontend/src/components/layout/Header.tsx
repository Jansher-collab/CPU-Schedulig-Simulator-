import { Menu, Bell, Search } from "lucide-react";
import { useLocation } from "react-router-dom";
import { navItems } from "./nav";

interface HeaderProps {
  onOpenMobile: () => void;
}

export function Header({ onOpenMobile }: HeaderProps) {
  const location = useLocation();
  const active = navItems.find((item) =>
    item.path === "/" ? location.pathname === "/" : location.pathname.startsWith(item.path)
  );

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-border bg-[#0B1220]/80 backdrop-blur-md px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white/[0.02] text-cloud-muted hover:text-cloud hover:bg-white/[0.05] transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-cloud truncate">{active?.label ?? "Overview"}</p>
          <p className="hidden sm:block text-xs text-cloud-dim truncate">
            {active?.description ?? "CPU Scheduling Simulator workspace"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden md:flex items-center gap-2 h-10 px-3 rounded-xl border border-border bg-white/[0.02] text-cloud-dim min-w-[220px] lg:min-w-[280px]">
          <Search size={16} className="shrink-0" />
          <span className="text-sm truncate">CPU Scheduling Simulator</span>
        </div>
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-white/[0.02] text-cloud-muted hover:text-cloud hover:bg-white/[0.05] transition-colors"
          aria-label="Notifications (no new notifications)"
        >
          <Bell size={18} />
        </button>
        <div className="flex items-center gap-2 pl-1 sm:pl-2">
          <div className="hidden sm:block text-right">
            <p className="text-sm font-medium text-cloud leading-tight">Student Workspace</p>
            <p className="text-[11px] text-cloud-dim">Local environment</p>
          </div>
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan/30 to-cyan/10 border border-cyan/20 flex items-center justify-center text-cyan text-sm font-bold">
            CS
          </div>
        </div>
      </div>
    </header>
  );
}
