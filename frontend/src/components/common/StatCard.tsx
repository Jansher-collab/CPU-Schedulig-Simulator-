import type { ReactNode } from "react";
import { Card } from "./Card";
import { cn } from "../../utils/cn";

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  tone?: "default" | "cyan";
}) {
  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-cloud-dim">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-[-0.02em] text-cloud">{value}</p>
          <p className="mt-2 text-xs leading-5 text-cloud-dim">{hint}</p>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
            tone === "cyan"
              ? "bg-cyan-muted text-cyan border-cyan/15"
              : "bg-white/[0.04] text-cloud-muted border-border"
          )}
        >
          {icon}
        </div>
      </div>
      {tone === "cyan" && (
        <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-cyan/10 blur-2xl" />
      )}
    </Card>
  );
}
