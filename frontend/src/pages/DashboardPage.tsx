import { Link } from "react-router-dom";
import { Cpu, GitCompareArrows, ArrowRight, Clock3, Activity, BarChart3, Database, Percent } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { PageHeader } from "../components/common/PageHeader";
import { Card, CardDescription, CardHeader, CardTitle } from "../components/common/Card";
import { StatCard } from "../components/common/StatCard";
import { EmptyState } from "../components/common/EmptyState";
import { actionLinkClasses } from "../utils/actionStyles";
import { simulationsService } from "../services/simulationsService";
import cpuHero from "../assets/images/cpu-hero.svg";

export function DashboardPage() {
  const reduce = useReducedMotion();
  const statsQuery = useQuery({ queryKey: ["dashboard-stats"], queryFn: simulationsService.stats });
  const stats = statsQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace overview"
        title="CPU Scheduling Simulator"
        description="A clear, visual workspace for exploring CPU scheduling. Run simulations, compare algorithms, and review real saved history from MongoDB."
        icon={<Activity size={22} />}
        actions={<Link to="/simulator" className="inline-flex items-center justify-center gap-2 font-semibold tracking-[-0.01em] transition-all duration-200 h-10 px-4 text-sm rounded-xl bg-cyan text-[#062026] hover:bg-cyan-soft shadow-[0_0_0_1px_rgba(6,182,212,0.35),0_8px_20px_rgba(6,182,212,0.18)]">Open simulator <ArrowRight size={16} /></Link>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="relative overflow-hidden p-0">
          <div className="grid md:grid-cols-2 min-h-[260px]">
            <div className="p-6 sm:p-8 flex flex-col justify-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan mb-3">Live workspace</p>
              <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-cloud">Real simulation data, not placeholders.</h2>
              <p className="mt-3 text-sm leading-7 text-cloud-dim max-w-lg">Dashboard metrics are loaded from saved MongoDB simulation records. Save a simulation run to see analytics populate.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/compare" className={actionLinkClasses}>Compare algorithms</Link>
                <Link to="/history" className={actionLinkClasses}>View history <ArrowRight size={16} /></Link>
              </div>
            </div>
            <div className="relative min-h-[220px] border-t md:border-t-0 md:border-l border-border bg-[#0A1222]">
              <motion.img src={cpuHero} alt="CPU scheduling illustration" className="absolute inset-0 h-full w-full object-cover" initial={reduce ? false : { opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: "easeOut" }} />
            </div>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <StatCard label="Saved simulations" value={stats ? String(stats.totalSimulations) : "—"} hint={stats ? "Total records in MongoDB" : "Loading from database..."} icon={<Database size={18} />} tone="cyan" />
          <StatCard label="Most used algorithm" value={stats?.mostUsedAlgorithm || "—"} hint={stats && stats.totalSimulations > 0 ? "Based on saved simulation history" : "No saved simulations yet"} icon={<Cpu size={18} />} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Avg. waiting time" value={stats && stats.totalSimulations > 0 ? String(stats.averageWaitingTime) : "—"} hint="Across saved simulations" icon={<Clock3 size={18} />} />
        <StatCard label="Avg. turnaround time" value={stats && stats.totalSimulations > 0 ? String(stats.averageTurnaroundTime) : "—"} hint="Across saved simulations" icon={<BarChart3 size={18} />} />
        <StatCard label="Avg. CPU utilization" value={stats && stats.totalSimulations > 0 ? `${stats.averageCpuUtilization}%` : "—"} hint="Across saved simulations" icon={<Percent size={18} />} />
        <StatCard label="Algorithms used" value={stats ? String(stats.algorithmUsage.length) : "—"} hint="Distinct algorithms in history" icon={<GitCompareArrows size={18} />} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Algorithm usage</CardTitle>
              <CardDescription>Distribution of saved simulations by algorithm.</CardDescription>
            </div>
          </CardHeader>
          {statsQuery.isLoading && <p className="text-sm text-cloud-dim">Loading analytics...</p>}
          {statsQuery.isError && <p className="text-sm text-red-300">Could not load analytics. {(statsQuery.error as Error).message}</p>}
          {stats && stats.algorithmUsage.length === 0 && <p className="text-sm text-cloud-dim">No data yet. Run and save a simulation to populate this chart.</p>}
          {stats && stats.algorithmUsage.length > 0 && (
            <div className="space-y-3">
              {stats.algorithmUsage.map((a) => {
                const max = Math.max(...stats.algorithmUsage.map(x => x.count), 1);
                return (
                  <div key={a.algorithm}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-cloud-muted">{a.label || a.algorithm}</span>
                      <span className="text-cloud-dim tabular-nums">{a.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div className="h-full rounded-full bg-cyan" style={{ width: `${(a.count / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-cloud">Recent activity</h2>
              <p className="text-sm text-cloud-dim mt-1">Latest saved simulations from MongoDB.</p>
            </div>
            <Link to="/history" className="text-sm text-cyan hover:text-cyan-soft transition-colors">View all</Link>
          </div>
          {stats && stats.recentSimulations.length > 0 ? (
            <Card className="p-0 overflow-hidden">
              <ul className="divide-y divide-border/70">
                {stats.recentSimulations.map((s) => (
                  <li key={s.id} className="px-5 py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-cloud truncate">{s.name}</p>
                      <p className="text-xs text-cloud-dim mt-1">{s.algorithm} · Avg WT {s.averageWaitingTime} · {new Date(s.createdAt).toLocaleString()}</p>
                    </div>
                    <span className="text-xs text-cloud-dim tabular-nums shrink-0">{s.cpuUtilization}% CPU</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <EmptyState icon={<Clock3 size={24} />} title="No simulations yet" description="Run and save a simulation to see real analytics and recent activity here." action={<Link to="/simulator" className={actionLinkClasses}>Go to simulator</Link>} />
          )}
        </div>
      </div>
    </div>
  );
}