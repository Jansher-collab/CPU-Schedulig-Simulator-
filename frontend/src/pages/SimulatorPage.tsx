import { useState } from "react";
import { Cpu, Plus, Trash2, Play, RotateCcw, Info, Shuffle, FlaskConical, AlertCircle, Save, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "../components/common/PageHeader";
import { Card, CardDescription, CardHeader, CardTitle } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { EmptyState } from "../components/common/EmptyState";
import { Badge } from "../components/common/Badge";
import { GanttChart } from "../components/simulator/GanttChart";
import { schedulingService } from "../services/schedulingService";
import { simulationsService } from "../services/simulationsService";
import { aiService } from "../services/aiService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AlgorithmCode, RunSimulationRequest, SimulationResult } from "../types";
import { cn } from "../utils/cn";

type ProcessRow = { id: string; name: string; arrival: string; burst: string; priority: string };

const defaultRows: ProcessRow[] = [
  { id: "1", name: "P1", arrival: "0", burst: "5", priority: "2" },
  { id: "2", name: "P2", arrival: "1", burst: "3", priority: "1" },
  { id: "3", name: "P3", arrival: "2", burst: "8", priority: "3" },
];

const algorithms: { value: AlgorithmCode; label: string }[] = [
  { value: "FCFS", label: "First-Come, First-Served (FCFS)" },
  { value: "SJF", label: "Shortest Job First (SJF)" },
  { value: "SRTF", label: "Shortest Remaining Time First (SRTF)" },
  { value: "PRIORITY_NP", label: "Priority (Non-preemptive)" },
  { value: "PRIORITY_P", label: "Priority (Preemptive)" },
  { value: "RR", label: "Round Robin (RR)" },
];

const sampleCases: { name: string; rows: ProcessRow[]; algorithm: AlgorithmCode; quantum?: string }[] = [
  {
    name: "Basic",
    algorithm: "FCFS",
    rows: [
      { id: "s1", name: "P1", arrival: "0", burst: "5", priority: "2" },
      { id: "s2", name: "P2", arrival: "1", burst: "3", priority: "1" },
      { id: "s3", name: "P3", arrival: "2", burst: "8", priority: "3" },
    ],
  },
  {
    name: "SRTF preemption",
    algorithm: "SRTF",
    rows: [
      { id: "s4", name: "P1", arrival: "0", burst: "8", priority: "1" },
      { id: "s5", name: "P2", arrival: "1", burst: "4", priority: "1" },
      { id: "s6", name: "P3", arrival: "2", burst: "2", priority: "1" },
      { id: "s7", name: "P4", arrival: "3", burst: "1", priority: "1" },
    ],
  },
  {
    name: "Round Robin",
    algorithm: "RR",
    quantum: "2",
    rows: [
      { id: "s8", name: "P1", arrival: "0", burst: "5", priority: "1" },
      { id: "s9", name: "P2", arrival: "1", burst: "4", priority: "1" },
      { id: "s10", name: "P3", arrival: "2", burst: "2", priority: "1" },
    ],
  },
];

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadInitialState(): { rows: ProcessRow[]; algorithm: AlgorithmCode; quantum: string } {
  try {
    const raw = sessionStorage.getItem("cpu-sim:load");
    if (!raw) return { rows: defaultRows, algorithm: "FCFS", quantum: "2" };
    sessionStorage.removeItem("cpu-sim:load");
    const loaded = JSON.parse(raw) as { algorithm: AlgorithmCode; timeQuantum?: number | null; processes: { processId: string; arrivalTime: number; burstTime: number; priority: number }[] };
    if (loaded?.processes?.length) {
      return {
        rows: loaded.processes.map((p) => ({ id: makeId(), name: p.processId, arrival: String(p.arrivalTime), burst: String(p.burstTime), priority: String(p.priority) })),
        algorithm: loaded.algorithm || "FCFS",
        quantum: loaded.timeQuantum != null ? String(loaded.timeQuantum) : "2",
      };
    }
  } catch { /* ignore */ }
  return { rows: defaultRows, algorithm: "FCFS", quantum: "2" };
}

export function SimulatorPage() {
  const [initial] = useState(loadInitialState);
  const [rows, setRows] = useState<ProcessRow[]>(initial.rows);
  const [algorithm, setAlgorithm] = useState<AlgorithmCode>(initial.algorithm);
  const [quantum, setQuantum] = useState(initial.quantum);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiExplainError, setAiExplainError] = useState<string | null>(null);
  const [aiExplaining, setAiExplaining] = useState(false);
  const queryClient = useQueryClient();
  const saveMutation = useMutation({
    mutationFn: simulationsService.save,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulations"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast.success("Simulation saved to history.");
    },
    onError: (err: Error) => toast.error("Could not save simulation.", { description: err.message }),
  });

  const isRoundRobin = algorithm === "RR";

  function updateRow(id: string, key: keyof ProcessRow, value: string) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  }

  function addRow() {
    const next = rows.length + 1;
    setRows((prev) => [...prev, { id: makeId(), name: `P${next}`, arrival: "0", burst: "1", priority: "1" }]);
  }

  function removeRow(id: string) {
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((r) => r.id !== id)));
  }

  function clearAll() {
    setRows([{ id: makeId(), name: "P1", arrival: "0", burst: "1", priority: "1" }]);
    setResult(null);
    setErrors([]);
  }

  function reset() {
    setRows(defaultRows);
    setAlgorithm("FCFS");
    setQuantum("2");
    setResult(null);
    setErrors([]);
  }

  function randomize() {
    const count = 4 + Math.floor(Math.random() * 3); // 4-6
    const next: ProcessRow[] = Array.from({ length: count }, (_, i) => ({
      id: makeId(),
      name: `P${i + 1}`,
      arrival: String(Math.floor(Math.random() * 6)),
      burst: String(1 + Math.floor(Math.random() * 9)),
      priority: String(1 + Math.floor(Math.random() * 5)),
    }));
    setRows(next);
    setResult(null);
    setErrors([]);
    toast.success("Random processes generated.");
  }

  function applySample(sample: typeof sampleCases[number]) {
    setRows(sample.rows.map(r => ({ ...r, id: makeId() })));
    setAlgorithm(sample.algorithm);
    if (sample.quantum) setQuantum(sample.quantum);
    setResult(null);
    setErrors([]);
    toast.success(`Loaded sample: ${sample.name}`);
  }

  function validateLocal(): string[] {
    const issues: string[] = [];
    if (rows.length === 0) issues.push("At least one process is required.");
    const names = rows.map(r => r.name.trim().toUpperCase());
    if (new Set(names).size !== names.length) issues.push("Process IDs/names must be unique.");
    rows.forEach((r, idx) => {
      const label = r.name.trim() || `Row ${idx + 1}`;
      if (!r.name.trim()) issues.push(`Row ${idx + 1}: Process name is required.`);
      if (r.arrival === "" || Number.isNaN(Number(r.arrival)) || !Number.isInteger(Number(r.arrival)) || Number(r.arrival) < 0)
        issues.push(`${label}: Arrival time must be a non-negative integer.`);
      if (r.burst === "" || Number.isNaN(Number(r.burst)) || !Number.isInteger(Number(r.burst)) || Number(r.burst) <= 0)
        issues.push(`${label}: Burst time must be a positive integer.`);
      if (r.priority === "" || Number.isNaN(Number(r.priority)) || !Number.isInteger(Number(r.priority)))
        issues.push(`${label}: Priority must be a valid integer.`);
    });
    if (isRoundRobin) {
      if (quantum === "" || Number.isNaN(Number(quantum)) || !Number.isInteger(Number(quantum)) || Number(quantum) <= 0)
        issues.push("Time quantum must be a positive integer for Round Robin.");
    }
    return issues;
  }

  async function runSimulation() {
    const localErrors = validateLocal();
    if (localErrors.length > 0) {
      setErrors(localErrors);
      toast.error("Please fix the validation errors before running.");
      return;
    }

    const payload: RunSimulationRequest = {
      algorithm,
      timeQuantum: isRoundRobin ? Number(quantum) : null,
      processes: rows.map(r => ({
        processId: r.name.trim(),
        arrivalTime: Number(r.arrival),
        burstTime: Number(r.burst),
        priority: Number(r.priority),
      })),
    };

    setLoading(true);
    setErrors([]);
    try {
      const data = await schedulingService.run(payload);
      setResult(data);
      setAiExplanation(null);
      setAiExplainError(null);
      sessionStorage.setItem("cpu-sim:lastResult", JSON.stringify(data));
      toast.success("Simulation completed.", { description: data.algorithmDisplayName });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Simulation failed.";
      setErrors([message]);
      toast.error("Simulation failed.", { description: message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Core workspace"
        title="CPU Scheduling Simulator"
        description="Define processes, choose an algorithm, and run a real scheduling simulation. Results are calculated by the backend engine and visualized on an interactive Gantt chart."
        icon={<Cpu size={22} />}
        actions={<Badge tone="cyan">Live engine</Badge>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <Card className="min-w-0">
          <CardHeader className="flex-col sm:flex-row sm:items-start">
            <div>
              <CardTitle>Process configuration</CardTitle>
              <CardDescription>Add the processes you want to schedule. Use non-negative arrival times and positive burst times.</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2 self-start">
              <Button variant="secondary" size="sm" onClick={addRow}>
                <Plus size={16} />
                Add process
              </Button>
              <Button variant="ghost" size="sm" onClick={randomize} className="text-cloud-muted">
                <Shuffle size={16} />
                Random
              </Button>
            </div>
          </CardHeader>

          <div className="overflow-x-auto -mx-1 px-1">
            <table className="min-w-[640px] w-full text-sm">
              <thead>
                <tr className="text-left text-cloud-dim border-b border-border">
                  <th className="font-medium py-3 pr-3">Process</th>
                  <th className="font-medium py-3 pr-3">Arrival time</th>
                  <th className="font-medium py-3 pr-3">Burst time</th>
                  <th className="font-medium py-3 pr-3">Priority</th>
                  <th className="font-medium py-3 w-16 text-right">Remove</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-border/70 last:border-0">
                    <td className="py-3 pr-3">
                      <input
                        value={row.name}
                        onChange={(e) => updateRow(row.id, "name", e.target.value)}
                        className="w-full h-10 rounded-lg border border-border bg-navy/40 px-3 text-cloud placeholder:text-cloud-dim/60 focus:border-cyan/50 focus:outline-none"
                        placeholder="P1"
                        aria-label={`Process name for row ${row.name}`}
                      />
                    </td>
                    <td className="py-3 pr-3">
                      <input
                        type="number"
                        min={0}
                        value={row.arrival}
                        onChange={(e) => updateRow(row.id, "arrival", e.target.value)}
                        className="w-full h-10 rounded-lg border border-border bg-navy/40 px-3 text-cloud focus:border-cyan/50 focus:outline-none"
                        aria-label={`Arrival time for ${row.name}`}
                      />
                    </td>
                    <td className="py-3 pr-3">
                      <input
                        type="number"
                        min={1}
                        value={row.burst}
                        onChange={(e) => updateRow(row.id, "burst", e.target.value)}
                        className="w-full h-10 rounded-lg border border-border bg-navy/40 px-3 text-cloud focus:border-cyan/50 focus:outline-none"
                        aria-label={`Burst time for ${row.name}`}
                      />
                    </td>
                    <td className="py-3 pr-3">
                      <input
                        type="number"
                        min={0}
                        value={row.priority}
                        onChange={(e) => updateRow(row.id, "priority", e.target.value)}
                        className="w-full h-10 rounded-lg border border-border bg-navy/40 px-3 text-cloud focus:border-cyan/50 focus:outline-none"
                        aria-label={`Priority for ${row.name}`}
                      />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-cloud-dim hover:text-danger hover:bg-danger/10 transition-colors disabled:opacity-40"
                        aria-label={`Remove ${row.name}`}
                        disabled={rows.length === 1}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-cloud-dim mr-1">Sample cases:</span>
            {sampleCases.map((s) => (
              <Button
                key={s.name}
                variant="secondary"
                size="sm"
                onClick={() => applySample(s)}
                className="h-8 px-2.5 text-xs"
              >
                <FlaskConical size={13} />
                {s.name}
              </Button>
            ))}
            <Button type="button" variant="secondary" size="sm" onClick={clearAll} className="ml-auto h-8 text-xs">
              Clear all
            </Button>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Algorithm settings</CardTitle>
                <CardDescription>Select the scheduling strategy to apply to this process set.</CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-4">
              <label className="block">
                <span className="text-sm font-medium text-cloud">Algorithm</span>
                <select
                  value={algorithm}
                  onChange={(e) => setAlgorithm(e.target.value as AlgorithmCode)}
                  className="mt-2 w-full h-11 rounded-xl border border-border bg-navy/40 px-3 text-cloud focus:border-cyan/50 focus:outline-none"
                >
                  {algorithms.map((a) => (
                    <option key={a.value} value={a.value} className="bg-[#111A2E]">
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={isRoundRobin ? "block" : "block opacity-60"}>
                <span className="text-sm font-medium text-cloud">Time quantum (Round Robin)</span>
                <input
                  type="number"
                  min={1}
                  value={quantum}
                  onChange={(e) => setQuantum(e.target.value)}
                  disabled={!isRoundRobin}
                  className="mt-2 w-full h-11 rounded-xl border border-border bg-navy/40 px-3 text-cloud focus:border-cyan/50 focus:outline-none disabled:cursor-not-allowed"
                />
                <span className="mt-2 block text-xs text-cloud-dim">
                  {isRoundRobin ? "Used to determine each process time slice." : "Enable Round Robin to configure a time quantum."}
                </span>
              </label>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button onClick={runSimulation} className="sm:flex-1" disabled={loading}>
                  <Play size={16} />
                  {loading ? "Running..." : "Run simulation"}
                </Button>
                <Button variant="secondary" onClick={reset} disabled={loading}>
                  <RotateCcw size={16} />
                  Reset
                </Button>
              </div>

              {errors.length > 0 && (
                <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-red-200">
                  <div className="flex items-center gap-2 font-medium mb-2">
                    <AlertCircle size={16} />
                    Please review the following:
                  </div>
                  <ul className="space-y-1 list-disc pl-5 text-red-200/90">
                    {errors.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              )}

              <div className="flex gap-3 rounded-xl border border-border bg-white/[0.02] p-4 text-sm text-cloud-dim">
                <Info size={16} className="mt-0.5 shrink-0 text-cyan" />
                <p className="leading-6">
                  Scheduling is calculated by the backend engine. Metrics include waiting time, turnaround time, response time, CPU utilization, throughput, and context switches.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-cloud">Gantt chart</h2>
          <p className="text-sm text-cloud-dim mt-1">Timeline visualization of CPU execution order. Hover segments for details.</p>
        </div>
        {result ? (
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              <div className="text-sm text-cloud-dim">Result ready. You can save this run or ask AI to explain it.</div>
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={saveMutation.isPending}
                  onClick={() => saveMutation.mutate({
                    name: `${result.algorithmDisplayName} - ${result.processes.length} processes`,
                    algorithm: result.algorithm,
                    timeQuantum: result.timeQuantum ?? null,
                    processes: result.processes,
                    ganttChart: result.ganttChart,
                    processResults: result.processResults,
                    metrics: result.metrics,
                  })}
                >
                  <Save size={15} />
                  {saveMutation.isPending ? "Saving..." : "Save simulation"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={aiExplaining}
                  onClick={async () => {
                    setAiExplaining(true); setAiExplainError(null);
                    try { const res = await aiService.explain(result); setAiExplanation(res.reply); }
                    catch (e) { setAiExplainError(e instanceof Error ? e.message : "AI explanation failed."); }
                    finally { setAiExplaining(false); }
                  }}
                >
                  {aiExplaining ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  {aiExplaining ? "Explaining..." : "Explain with AI"}
                </Button>
              </div>
            </div>
            <GanttChart key={`${result.algorithm}-${result.metrics.totalTime}-${result.ganttChart.length}-${result.processResults.length}`} segments={result.ganttChart} />
            {(aiExplanation || aiExplainError) && (
              <div className="mt-5 rounded-xl border border-border bg-navy/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles size={15} className="text-cyan" />
                  <p className="text-sm font-medium text-cloud">AI explanation</p>
                  <span className="text-[11px] text-cloud-dim">(based on backend-calculated results)</span>
                </div>
                {aiExplainError ? <p className="text-sm text-red-300">{aiExplainError}</p> : <p className="text-sm leading-7 text-cloud-muted whitespace-pre-wrap">{aiExplanation}</p>}
              </div>
            )}
          </Card>
        ) : (
          <EmptyState
            icon={<Cpu size={24} />}
            title="No simulation results yet"
            description="Run a simulation to generate a Gantt chart showing how each process occupies the CPU over time."
          />
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-cloud">Performance metrics</h2>
            <p className="text-sm text-cloud-dim mt-1">Calculated from the backend scheduling result.</p>
          </div>
          <Card>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Avg. waiting time", value: result ? `${result.metrics.averageWaitingTime}` : "—", hint: "time units" },
                { label: "Avg. turnaround time", value: result ? `${result.metrics.averageTurnaroundTime}` : "—", hint: "time units" },
                { label: "Avg. response time", value: result ? `${result.metrics.averageResponseTime}` : "—", hint: "time units" },
                { label: "CPU utilization", value: result ? `${result.metrics.cpuUtilization}%` : "—", hint: "busy / total time" },
                { label: "Throughput", value: result ? `${result.metrics.throughput}` : "—", hint: "processes / time unit" },
                { label: "Context switches", value: result ? `${result.metrics.contextSwitches}` : "—", hint: "process-to-process" },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-border bg-navy/30 p-4">
                  <p className="text-xs text-cloud-dim">{m.label}</p>
                  <p className="mt-2 text-xl font-semibold text-cloud tabular-nums">{m.value}</p>
                  <p className="mt-1 text-[11px] text-cloud-dim/80">{m.hint}</p>
                </div>
              ))}
            </div>
            {result && (
              <p className="mt-4 text-xs leading-5 text-cloud-dim">
                Total time: {result.metrics.totalTime} (busy {result.metrics.totalBusyTime}, idle {result.metrics.totalIdleTime}) · Algorithm: {result.algorithmDisplayName}{result.timeQuantum ? ` (q=${result.timeQuantum})` : ""}
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-cloud">Per-process results</h2>
            <p className="text-sm text-cloud-dim mt-1">Completion, turnaround, waiting, and response times.</p>
          </div>
          <Card className="overflow-hidden">
            {result ? (
              <div className="overflow-x-auto -mx-1 px-1">
                <table className="min-w-[560px] w-full text-sm">
                  <thead>
                    <tr className="text-left text-cloud-dim border-b border-border">
                      <th className="font-medium py-2 pr-3">Process</th>
                      <th className="font-medium py-2 pr-3">AT</th>
                      <th className="font-medium py-2 pr-3">BT</th>
                      <th className="font-medium py-2 pr-3">Prio</th>
                      <th className="font-medium py-2 pr-3">CT</th>
                      <th className="font-medium py-2 pr-3">TAT</th>
                      <th className="font-medium py-2 pr-3">WT</th>
                      <th className="font-medium py-2">RT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.processResults.map((p) => (
                      <tr key={p.processId} className="border-b border-border/60 last:border-0">
                        <td className="py-2.5 pr-3 font-medium text-cloud">{p.processId}</td>
                        <td className="py-2.5 pr-3 text-cloud-muted tabular-nums">{p.arrivalTime}</td>
                        <td className="py-2.5 pr-3 text-cloud-muted tabular-nums">{p.burstTime}</td>
                        <td className="py-2.5 pr-3 text-cloud-muted tabular-nums">{p.priority}</td>
                        <td className="py-2.5 pr-3 text-cloud-muted tabular-nums">{p.completionTime}</td>
                        <td className="py-2.5 pr-3 text-cloud-muted tabular-nums">{p.turnaroundTime}</td>
                        <td className="py-2.5 pr-3 text-cloud-muted tabular-nums">{p.waitingTime}</td>
                        <td className="py-2.5 text-cloud-muted tabular-nums">{p.responseTime}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-cloud-dim">
                Run a simulation to see per-process metrics.
              </div>
            )}
          </Card>

          {result && (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Execution sequence</CardTitle>
                  <CardDescription>The order the CPU executed processes (merged contiguous segments).</CardDescription>
                </div>
              </CardHeader>
              <div className="flex flex-wrap gap-2">
                {result.ganttChart.map((seg, i) => (
                  <span
                    key={`${seg.processId}-${seg.startTime}-${i}`}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs",
                      seg.isIdle
                        ? "border-border bg-white/[0.03] text-cloud-dim"
                        : "border-cyan/20 bg-cyan-muted text-cyan-soft"
                    )}
                  >
                    <span className="font-semibold">{seg.processName}</span>
                    <span className="text-cloud-dim">{seg.startTime}-{seg.endTime}</span>
                  </span>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}