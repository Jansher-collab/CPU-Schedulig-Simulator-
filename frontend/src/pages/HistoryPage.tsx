import { useState } from "react";
import { History, Search, Trash2, Eye, RefreshCw, Sparkles } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PageHeader } from "../components/common/PageHeader";
import { Card } from "../components/common/Card";
import { EmptyState } from "../components/common/EmptyState";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { simulationsService, type SimulationDetail } from "../services/simulationsService";
import { GanttChart } from "../components/simulator/GanttChart";

export function HistoryPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [algorithm, setAlgorithm] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SimulationDetail | null>(null);

  const query = useQuery({
    queryKey: ["simulations", { search, algorithm, sort, page }],
    queryFn: () => simulationsService.list({ search: search || undefined, algorithm: algorithm === "ALL" ? undefined : algorithm, sort, page, pageSize: 10 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => simulationsService.remove(id),
    onSuccess: () => {
      toast.success("Simulation deleted.");
      qc.invalidateQueries({ queryKey: ["simulations"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setSelected(null);
    },
    onError: (e: Error) => toast.error("Delete failed.", { description: e.message }),
  });

  async function view(id: string) {
    try {
      const detail = await simulationsService.getById(id);
      setSelected(detail);
    } catch (e) {
      toast.error("Could not load simulation.", { description: e instanceof Error ? e.message : "Unknown error" });
    }
  }

  function loadIntoSimulator(detail: SimulationDetail) {
    sessionStorage.setItem("cpu-sim:load", JSON.stringify({
      algorithm: detail.algorithm,
      timeQuantum: detail.timeQuantum,
      processes: detail.processes,
    }));
    toast.success("Simulation loaded. Open the Simulator page to use it.", { description: detail.name });
  }

  const items = query.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Records"
        title="Simulation History"
        description="Browse, search, inspect, and manage saved simulations stored in MongoDB."
        icon={<History size={22} />}
        actions={<Badge tone="neutral">MongoDB: simulations</Badge>}
      />

      <Card>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cloud-dim" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              placeholder="Search by name, algorithm, notes..."
              className="w-full h-10 rounded-xl border border-border bg-navy/40 pl-9 pr-3 text-sm text-cloud placeholder:text-cloud-dim/70 focus:border-cyan/50 focus:outline-none"
              aria-label="Search simulations"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select value={algorithm} onChange={(e) => { setPage(1); setAlgorithm(e.target.value); }} className="h-10 rounded-xl border border-border bg-navy/40 px-3 text-sm text-cloud">
              <option value="ALL" className="bg-[#111A2E]">All algorithms</option>
              {["FCFS","SJF","SRTF","PRIORITY_NP","PRIORITY_P","RR"].map(a => <option key={a} value={a} className="bg-[#111A2E]">{a}</option>)}
            </select>
            <select value={sort} onChange={(e) => { setPage(1); setSort(e.target.value); }} className="h-10 rounded-xl border border-border bg-navy/40 px-3 text-sm text-cloud">
              <option value="newest" className="bg-[#111A2E]">Newest first</option>
              <option value="oldest" className="bg-[#111A2E]">Oldest first</option>
              <option value="name" className="bg-[#111A2E]">Name</option>
              <option value="avgwait" className="bg-[#111A2E]">Lowest avg wait</option>
              <option value="avgturnaround" className="bg-[#111A2E]">Lowest avg turnaround</option>
            </select>
            <Button variant="secondary" size="sm" onClick={() => query.refetch()}><RefreshCw size={14} />Refresh</Button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto -mx-1 px-1">
          <table className="min-w-[860px] w-full text-sm">
            <thead>
              <tr className="text-left text-cloud-dim border-b border-border">
                <th className="font-medium py-3 pr-4">Name</th>
                <th className="font-medium py-3 pr-4">Algorithm</th>
                <th className="font-medium py-3 pr-4">Processes</th>
                <th className="font-medium py-3 pr-4">Avg wait</th>
                <th className="font-medium py-3 pr-4">Avg TAT</th>
                <th className="font-medium py-3 pr-4">Created</th>
                <th className="font-medium py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {query.isLoading && (
                <tr><td colSpan={7} className="py-10 text-center text-cloud-dim">Loading saved simulations...</td></tr>
              )}
              {query.isError && (
                <tr><td colSpan={7} className="py-10 text-center text-red-300">Failed to load history. {(query.error as Error).message}</td></tr>
              )}
              {!query.isLoading && !query.isError && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="pt-6">
                    <EmptyState icon={<History size={24} />} title="No saved simulations" description="Run a simulation and click Save to store it in MongoDB." />
                  </td>
                </tr>
              )}
              {items.map((item) => (
                <tr key={item.id} className="border-b border-border/60 last:border-0">
                  <td className="py-3 pr-4 text-cloud font-medium">{item.name}</td>
                  <td className="py-3 pr-4 text-cloud-muted">{item.algorithm}{item.timeQuantum ? ` (q=${item.timeQuantum})` : ""}</td>
                  <td className="py-3 pr-4 text-cloud-muted tabular-nums">{item.processCount}</td>
                  <td className="py-3 pr-4 text-cloud-muted tabular-nums">{item.averageWaitingTime}</td>
                  <td className="py-3 pr-4 text-cloud-muted tabular-nums">{item.averageTurnaroundTime}</td>
                  <td className="py-3 pr-4 text-cloud-dim">{new Date(item.createdAt).toLocaleString()}</td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button onClick={() => view(item.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-cloud-muted hover:text-cloud hover:bg-white/[0.04]" aria-label="View details"><Eye size={15} /></button>
                      <button onClick={() => { if (confirm("Delete this simulation? This cannot be undone.")) deleteMutation.mutate(item.id); }} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-cloud-muted hover:text-danger hover:bg-danger/10" aria-label="Delete simulation"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {query.data && query.data.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span className="text-cloud-dim">Page {query.data.page} of {query.data.totalPages} ({query.data.totalCount} total)</span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>Previous</Button>
              <Button variant="secondary" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= query.data.totalPages}>Next</Button>
            </div>
          </div>
        )}
      </Card>

      {selected && (
        <Card>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan mb-1">Saved simulation</p>
              <h2 className="text-xl font-semibold text-cloud">{selected.name}</h2>
              <p className="mt-1 text-sm text-cloud-dim">{selected.algorithmDisplayName || selected.algorithm}{selected.timeQuantum ? ` (q=${selected.timeQuantum})` : ""} · {new Date(selected.createdAt).toLocaleString()}</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button variant="secondary" size="sm" onClick={() => loadIntoSimulator(selected)}>Load into Simulator</Button>
              <Button variant="ghost" size="sm" onClick={() => {
                const payload = {
                  algorithm: selected.algorithm,
                  algorithmDisplayName: selected.algorithmDisplayName || selected.algorithm,
                  timeQuantum: selected.timeQuantum,
                  processes: selected.processes,
                  ganttChart: selected.ganttChart,
                  processResults: selected.processResults,
                  metrics: {
                    averageWaitingTime: selected.averageWaitingTime,
                    averageTurnaroundTime: selected.averageTurnaroundTime,
                    averageResponseTime: selected.averageResponseTime,
                    cpuUtilization: selected.cpuUtilization,
                    throughput: selected.throughput,
                    contextSwitches: selected.contextSwitches,
                    totalBusyTime: selected.totalBusyTime,
                    totalIdleTime: selected.totalIdleTime,
                    totalTime: selected.totalTime,
                  },
                };
                sessionStorage.setItem("cpu-sim:ai-context", JSON.stringify({ type: "explain", label: selected.name, payload }));
                navigate("/assistant");
              }}><Sparkles size={15} />Explain with AI</Button>
              <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ["Avg wait", selected.averageWaitingTime],
              ["Avg turnaround", selected.averageTurnaroundTime],
              ["CPU utilization", `${selected.cpuUtilization}%`],
              ["Context switches", selected.contextSwitches],
            ].map(([k,v]) => (
              <div key={String(k)} className="rounded-xl border border-border bg-navy/30 p-3">
                <p className="text-xs text-cloud-dim">{k}</p>
                <p className="mt-1 text-lg font-semibold text-cloud tabular-nums">{String(v)}</p>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <h3 className="text-sm font-semibold text-cloud mb-3">Gantt chart</h3>
            <GanttChart key={selected.id} segments={selected.ganttChart} />
          </div>
        </Card>
      )}
    </div>
  );
}