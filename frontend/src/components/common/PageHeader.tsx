import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
  icon?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions, icon }: PageHeaderProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between mb-6 sm:mb-8"
    >
      <div className="flex items-start gap-4 min-w-0">
        {icon && (
          <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-muted text-cyan border border-cyan/15">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan mb-2">
              {eyebrow}
            </p>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-cloud text-balance">
            {title}
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] leading-7 text-cloud-dim max-w-3xl">
            {description}
          </p>
        </div>
      </div>
      {actions && <div className="flex items-center gap-3 shrink-0">{actions}</div>}
    </motion.div>
  );
}
