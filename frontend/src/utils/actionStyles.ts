import { cn } from "./cn";

// Shared Electric Cyan / deep teal action accent used by buttons and action links.
export const actionAccent =
  "bg-[#0E7490] text-cloud border border-cyan/30 hover:bg-[#0891B2] hover:border-cyan/50 shadow-[0_0_0_1px_rgba(6,182,212,0.12)]";

export const buttonBaseClasses =
  "inline-flex items-center justify-center gap-2 font-semibold tracking-[-0.01em] transition-all duration-200 active:translate-y-px disabled:opacity-55 disabled:translate-y-0 disabled:cursor-not-allowed disabled:shadow-none disabled:bg-slate-panel-2 disabled:text-cloud-dim disabled:border-border disabled:hover:bg-slate-panel-2 disabled:hover:text-cloud-dim disabled:hover:border-border";

export const actionLinkClasses = cn(
  buttonBaseClasses,
  "h-10 px-4 text-sm rounded-xl",
  actionAccent
);
