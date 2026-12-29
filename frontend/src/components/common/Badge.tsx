import type { ReactNode } from "react";
import { cn } from "../../utils/cn";

type BadgeTone = "cyan" | "neutral" | "success" | "warning";

const tones: Record<BadgeTone, string> = {
  cyan: "bg-cyan-muted text-cyan-soft border-cyan/20",
  neutral: "bg-white/5 text-cloud-muted border-border",
  success: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20",
  warning: "bg-amber-400/10 text-amber-300 border-amber-400/20",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
