import { useMemo, useState } from "react";
import { Check, GitCompareArrows, Play, Plus, Trash2, Shuffle, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { PageHeader } from "../components/common/PageHeader";
import { Card, CardDescription, CardHeader, CardTitle } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { EmptyState } from "../components/common/EmptyState";
import { Badge } from "../components/common/Badge";
import { schedulingService, type CompareResponse } from "../services/schedulingService";
import { aiService } from "../services/aiService";
import type { AlgorithmCode } from "../types";
import { cn } from "../utils/cn";

type Row = { id: string; name: string; arrival: string; burst: string; priority: string };
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const defaultRows: Row[] = [
  { id: "c1", name: "P1", arrival: "0", burst: "5", priority: "2" },
  { id: "c2", name: "P2", arrival: "1", burst: "3", priority: "1" },
  { id: "c3", name: "P3", arrival: "2", burst: "8", priority: "3" },
  { id: "c4", name: "P4", arrival: "3", burst: "6", priority: "2" },
];
const algos: { value: AlgorithmCode; label: string }[] = [
  { value: "FCFS", label: "FCFS" },
  { value: "SJF", label: "SJF" },
  { value: "SRTF", label: "SRTF" },
  { value: "PRIORITY_NP", label: "Priority (NP)" },
  { value: "PRIORITY_P", label: "Priority (P)" },
  { value: "RR", label: "Round Robin" },
];

export function ComparePage() {
  const [rows, setRows] = useState<Row[]>(defaultRows);
  const [selected, setSelected] = useState<AlgorithmCode[]>(["FCFS", "SJF", "SRTF", "RR"]);
  const [quantum, setQuantum] = useState("2");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const hasRR = selected.includes("RR");

  function toggleAlg(a: AlgorithmCode) {
    setSelected(prev => prev.includes(a) ? (prev.length === 1 ? prev : prev.filter(x => x !== a)) : [...prev, a]);
  }
  function updateRow(id: string, key: keyof Row, value: string) {
    setRows(prev => prev.map(r => r.id === id ? { ...r, [key]: value } : r));
  }
  function addRow() { setRows(prev => [...prev, { id: makeId(), name: `P${prev.length + 1}`, arrival: "0", burst: "1", priority: "1" }]); }
  function removeRow(id: string) { setRows(prev => prev.length === 1 ? prev : prev.filter(r => r.id !== id)); }
  function randomize() {
    const count = 4 + Math.floor(Math.random() * 3);
    setRows(Array.from({ length: count }, (_, i) => ({ id: makeId(), name: `P${i + 1}`, arrival: String(Math.floor(Math.random() * 5)), burst: String(1 + Math.floor(Math.random() * 8)), priority: String(1 + Math.floor(Math.random() * 4)) })));
  }

  async function runCompare() {
    // local validation
    const names = rows.map(r => r.name.trim().toUpperCase());
    if (new Set(names).size !== names.length) { toast.error("Process names must be unique."); return; }
    for (const r of rows) {
      if (!r.name.trim() || !Number.isInteger(Number(r.arrival)) || Number(r.arrival) < 0 || !Number.isInteger(Number(r.burst)) || Number(r.burst) <= 0 || !Number.isInteger(Number(r.priority))) {
        toast.error("Please enter valid process values (arrival >= 0, burst > 0, integer priority)."); return;
      }
    }
    if (hasRR && (!Number.isInteger(Number(quantum)) || Number(quantum) <= 0)) { toast.error("Time quantum must be a positive integer."); return; }

    setLoading(true);
    try {
      const data = await schedulingService.compare({
        algorithms: selected,
        timeQuantum: hasRR ? Number(quantum) : null,
        processes: rows.map(r => ({ processId: r.name.trim(), arrivalTime: Number(r.arrival), burstTime: Number(r.burst), priority: Number(r.priority) })),
      });
      setResult(data);
      setAiAnalysis(null);
      setAiError(null);
      toast.success("Comparison completed.");
    } catch (e) {
      toast.error("Comparison failed.", { description: e instanceof Error ? e.message : "Unknown error" });
    } finally {
      setLoading(false);
    }
  }

  const chartData = useMemo(() => (result?.results || []).map(r => ({
    name: r.algorithm,
    "Avg Wait": r.result.metrics.averageWaitingTime,
    "Avg Turnaround": r.result.metrics.averageTurnaroundTime,
    "Avg Response": r.result.metrics.averageResponseTime,
    "CPU Utilization": r.result.metrics.cpuUtilization,
    "Throughput": r.result.metrics.throughput,
    "Context Switches": r.result.metrics.contextSwitches,
  })), [result]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analysis"
        title="Algorithm Comparison"
        description="Run the same process set across multiple algorithms and compare real backend-calculated metrics. The best algorithm depends on the metric and workload."
        icon={<GitCompareArrows size={22} />}
        actions={<Badge tone="cyan">Live comparison</Badge>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card className="min-w-0">
          <CardHeader className="flex-col sm:flex-row sm:items-start">
            <div>
              <CardTitle>Process set (shared)</CardTitle>
              <CardDescription>All selected algorithms will run on this same input.</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={addRow}><Plus size={15} />Add</Button>
              <Button variant="ghost" size="sm" onClick={randomize} className="text-cloud-muted"><Shuffle size={15} />Random</Button>
            </div>
          </CardHeader>
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="min-w-[560px] w-full text-sm">
              <thead><tr className="text-left text-cloud-dim border-b border-border">
                <th className="font-medium py-2 pr-3">Process</th><th className="font-medium py-2 pr-3">Arrival</th><th className="font-medium py-2 pr-3">Burst</th><th className="font-medium py-2 pr-3">Priority</th><th className="py-2 w-10"></th>
              </tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id} className="border-b border-border/60 last:border-0">
                    <td className="py-2 pr-3"><input value={r.name} onChange={e => updateRow(r.id, "name", e.target.value)} className="w-full h-9 rounded-lg border border-border bg-navy/40 px-2.5 text-cloud" /></td>
                    <td className="py-2 pr-3"><input type="number" min={0} value={r.arrival} onChange={e => updateRow(r.id, "arrival", e.target.value)} className="w-full h-9 rounded-lg border border-border bg-navy/40 px-2.5 text-cloud" /></td>
                    <td className="py-2 pr-3"><input type="number" min={1} value={r.burst} onChange={e => updateRow(r.id, "burst", e.target.value)} className="w-full h-9 rounded-lg border border-border bg-navy/40 px-2.5 text-cloud" /></td>
                    <td className="py-2 pr-3"><input type="number" value={r.priority} onChange={e => updateRow(r.id, "priority", e.target.value)} className="w-full h-9 rounded-lg border border-border bg-navy/40 px-2.5 text-cloud" /></td>
                    <td className="py-2 text-right"><button onClick={() => removeRow(r.id)} disabled={rows.length===1} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-cloud-dim hover:text-danger hover:bg-danger/10 disabled:opacity-40"><Trash2 size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <div>
              <CardTitle>Algorithms to compare</CardTitle>
              <CardDescription>Select two or more algorithms. Round Robin uses the configured quantum.</CardDescription>
            </div>
          </CardHeader>
          <div className="grid grid-cols-2 gap-2">
            {algos.map(a => {
              const active = selected.includes(a.value);
              return (
                <button key={a.value} type="button" onClick={() => toggleAlg(a.value)} aria-pressed={active}
                  className={cn(
                    "flex items-center gap-2.5 text-left rounded-xl border px-3 py-2.5 text-sm transition-colors",
                    active
                      ? "border-cyan/60 bg-cyan/15 text-cloud shadow-[0_0_0_1px_rgba(6,182,212,0.25)]"
                      : "border-border bg-white/[0.02] text-cloud-muted hover:text-cloud hover:border-border-strong"
                  )}>
                  <span className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                    active ? "border-cyan bg-cyan text-[#062026]" : "border-border-strong bg-navy/40"
                  )}>
                    {active && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className="font-medium">{a.label}</span>
                </button>
              );
            })}
          </div>
          <div className={`mt-4 ${hasRR ? "" : "opacity-60"}`}>
            <label className="block">
              <span className="text-sm font-medium text-cloud">Time quantum (RR)</span>
              <input type="number" min={1} value={quantum} onChange={e => setQuantum(e.target.value)} disabled={!hasRR}
                className="mt-2 w-full h-10 rounded-xl border border-border bg-navy/40 px-3 text-cloud disabled:cursor-not-allowed" />
            </label>
          </div>
          <div className="mt-5">
            <Button onClick={runCompare} disabled={loading} className="w-full sm:w-auto">
              <Play size={16} />{loading ? "Comparing..." : "Compare algorithms"}
            </Button>
          </div>
        </Card>
      </div>

      {result ? (
        <>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Metric comparison</CardTitle>
                <CardDescription>Lower is better for waiting/turnaround/response/context switches. Higher is better for CPU utilization/throughput.</CardDescription>
              </div>
            </CardHeader>
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: "#94A3B8", fontSize: 12 }} axisLine={{ stroke: "rgba(148,163,184,0.2)" }} tickLine={false} />
                  <YAxis tick={{ fill: "#94A3B8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(6,182,212,0.12)", stroke: "rgba(6,182,212,0.35)", strokeWidth: 1 }}
                    contentStyle={{
                      background: "rgba(11,18,32,0.96)",
                      border: "1px solid rgba(6,182,212,0.3)",
                      borderRadius: 12,
                      color: "#F8FAFC",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
                    }}
                    labelStyle={{ color: "#22D3EE", fontWeight: 600 }}
                    itemStyle={{ color: "#F8FAFC" }}
                  />
                  <Legend wrapperStyle={{ color: "#CBD5E1" }} />
                  <Bar dataKey="Avg Wait" fill="#06B6D4" radius={[4,4,0,0]} />
                  <Bar dataKey="Avg Turnaround" fill="#818CF8" radius={[4,4,0,0]} />
                  <Bar dataKey="Avg Response" fill="#F59E0B" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {result.winners.map(w => (
              <Card key={w.metric} className="p-4">
                <p className="text-xs text-cloud-dim">{w.metric}</p>
                <p className="mt-1 text-lg font-semibold text-cloud">{w.algorithm}</p>
                <p className="mt-1 text-sm text-cyan tabular-nums">{w.value}</p>
              </Card>
            ))}
          </div>

          <Card className="overflow-hidden">
            <CardHeader className="flex-col sm:flex-row sm:items-start">
              <div>
                <CardTitle>Per-algorithm results</CardTitle>
                <CardDescription>Actual backend results for the same process set.</CardDescription>
              </div>
              <Button variant="secondary" size="sm" disabled={aiLoading} onClick={async () => {
                if (!result) return;
                setAiLoading(true); setAiError(null);
                try { const res = await aiService.analyze(result); setAiAnalysis(res.reply); }
                catch (e) { setAiError(e instanceof Error ? e.message : "AI analysis failed."); }
                finally { setAiLoading(false); }
              }}>
                {aiLoading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                {aiLoading ? "Analyzing..." : "Analyze with AI"}
              </Button>
            </CardHeader>
            <div className="overflow-x-auto -mx-1 px-1">
              <table className="min-w-[860px] w-full text-sm">
                <thead><tr className="text-left text-cloud-dim border-b border-border">
                  <th className="py-2 pr-3 font-medium">Algorithm</th>
                  <th className="py-2 pr-3 font-medium">Avg WT</th>
                  <th className="py-2 pr-3 font-medium">Avg TAT</th>
                  <th className="py-2 pr-3 font-medium">Avg RT</th>
                  <th className="py-2 pr-3 font-medium">CPU %</th>
                  <th className="py-2 pr-3 font-medium">Throughput</th>
                  <th className="py-2 font-medium">Ctx switches</th>
                </tr></thead>
                <tbody>
                  {result.results.map(r => (
                    <tr key={r.algorithm} className="border-b border-border/60 last:border-0">
                      <td className="py-2.5 pr-3 font-medium text-cloud">{r.algorithmDisplayName}</td>
                      <td className="py-2.5 pr-3 tabular-nums text-cloud-muted">{r.result.metrics.averageWaitingTime}</td>
                      <td className="py-2.5 pr-3 tabular-nums text-cloud-muted">{r.result.metrics.averageTurnaroundTime}</td>
                      <td className="py-2.5 pr-3 tabular-nums text-cloud-muted">{r.result.metrics.averageResponseTime}</td>
                      <td className="py-2.5 pr-3 tabular-nums text-cloud-muted">{r.result.metrics.cpuUtilization}%</td>
                      <td className="py-2.5 pr-3 tabular-nums text-cloud-muted">{r.result.metrics.throughput}</td>
                      <td className="py-2.5 tabular-nums text-cloud-muted">{r.result.metrics.contextSwitches}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(aiAnalysis || aiError) && (
              <div className="mx-1 mt-5 mb-1 rounded-xl border border-border bg-navy/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles size={15} className="text-cyan" />
                  <p className="text-sm font-medium text-cloud">AI performance analysis</p>
                  <span className="text-[11px] text-cloud-dim">(based on backend-calculated comparison data)</span>
                </div>
                {aiError ? <p className="text-sm text-red-300">{aiError}</p> : <p className="text-sm leading-7 text-cloud-muted whitespace-pre-wrap">{aiAnalysis}</p>}
              </div>
            )}
          </Card>
        </>
      ) : (
        <EmptyState icon={<GitCompareArrows size={24} />} title="No comparison results yet" description="Select algorithms and run a comparison to see real metrics, winners, and charts." />
      )}
    </div>
  );
}