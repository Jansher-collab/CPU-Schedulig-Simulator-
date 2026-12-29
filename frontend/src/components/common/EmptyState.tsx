import type { ReactNode } from "react";
import { Card } from "./Card";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center text-center py-12 sm:py-14 px-6 min-h-[280px]">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] border border-border text-cloud-muted">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-cloud tracking-[-0.01em]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-cloud-dim">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </Card>
  );
}
