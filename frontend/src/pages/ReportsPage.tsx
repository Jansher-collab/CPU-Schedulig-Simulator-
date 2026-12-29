import { useState } from "react";
import { FileText, FileDown, Table2, Printer } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { PageHeader } from "../components/common/PageHeader";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { EmptyState } from "../components/common/EmptyState";
import { Badge } from "../components/common/Badge";
import { simulationsService, type SimulationDetail } from "../services/simulationsService";

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function csvEscape(v: unknown) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function ReportsPage() {
  const listQuery = useQuery({ queryKey: ["simulations", { page: 1, sort: "newest", report: true }], queryFn: () => simulationsService.list({ page: 1, pageSize: 20, sort: "newest" }) });
  const [selectedId, setSelectedId] = useState<string>("");
  const [detail, setDetail] = useState<SimulationDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const items = listQuery.data?.items ?? [];

  async function loadDetail(id: string) {
    if (!id) { setDetail(null); return; }
    setLoadingDetail(true);
    try {
      const d = await simulationsService.getById(id);
      setDetail(d);
    } catch (e) {
      toast.error("Failed to load simulation.", { description: e instanceof Error ? e.message : "Unknown error" });
    } finally { setLoadingDetail(false); }
  }

  function ensureDetail(): SimulationDetail | null {
    if (detail) return detail;
    const raw = sessionStorage.getItem("cpu-sim:lastResult");
    if (!raw) { toast.error("No simulation selected.", { description: "Select a saved simulation or run one in the Simulator first." }); return null; }
    try {
      const r = JSON.parse(raw);
      // adapt last run shape to detail-like shape
      return {
        id: "local-last-run",
        name: `${r.algorithmDisplayName || r.algorithm} (last run)`,
        algorithm: r.algorithm,
        algorithmDisplayName: r.algorithmDisplayName || r.algorithm,
        timeQuantum: r.timeQuantum ?? null,
        processCount: r.processes?.length ?? 0,
        averageWaitingTime: r.metrics.averageWaitingTime,
        averageTurnaroundTime: r.metrics.averageTurnaroundTime,
        averageResponseTime: r.metrics.averageResponseTime,
        cpuUtilization: r.metrics.cpuUtilization,
        throughput: r.metrics.throughput,
        contextSwitches: r.metrics.contextSwitches,
        totalBusyTime: r.metrics.totalBusyTime,
        totalIdleTime: r.metrics.totalIdleTime,
        totalTime: r.metrics.totalTime,
        createdAt: new Date().toISOString(),
        processes: r.processes || [],
        ganttChart: r.ganttChart || [],
        processResults: r.processResults || [],
      } as SimulationDetail;
    } catch {
      toast.error("No valid simulation data available.");
      return null;
    }
  }

  function exportPdf() {
    const d = ensureDetail();
    if (!d) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("CPU Scheduling Simulator - Simulation Report", 14, 16);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 23);
    doc.text(`Simulation: ${d.name}`, 14, 29);
    doc.text(`Algorithm: ${d.algorithmDisplayName || d.algorithm}${d.timeQuantum ? ` (Quantum: ${d.timeQuantum})` : ""}`, 14, 35);
    doc.text(`Created: ${new Date(d.createdAt).toLocaleString()}`, 14, 41);

    autoTable(doc, {
      startY: 48,
      head: [["Process", "Arrival", "Burst", "Priority"]],
      body: d.processes.map(p => [p.processId, p.arrivalTime, p.burstTime, p.priority]),
      theme: "grid",
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 9 },
    });

    const afterInputs = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 60;
    autoTable(doc, {
      startY: afterInputs + 8,
      head: [["Process", "CT", "TAT", "WT", "RT"]],
      body: d.processResults.map(p => [p.processId, p.completionTime, p.turnaroundTime, p.waitingTime, p.responseTime]),
      theme: "grid",
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 9 },
    });

    const afterResults = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || afterInputs + 20;
    autoTable(doc, {
      startY: afterResults + 8,
      head: [["Metric", "Value"]],
      body: [
        ["Average Waiting Time", d.averageWaitingTime],
        ["Average Turnaround Time", d.averageTurnaroundTime],
        ["Average Response Time", d.averageResponseTime],
        ["CPU Utilization (%)", d.cpuUtilization],
        ["Throughput", d.throughput],
        ["Context Switches", d.contextSwitches],
        ["Total Time", d.totalTime],
      ],
      theme: "grid",
      headStyles: { fillColor: [30, 41, 59] },
      styles: { fontSize: 9 },
    });

    const afterMetrics = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || afterResults + 20;
    const ganttText = d.ganttChart.map(s => `${s.processName}[${s.startTime}-${s.endTime}]`).join("  ->  ");
    doc.setFontSize(10);
    doc.text("Execution timeline:", 14, afterMetrics + 10);
    const lines = doc.splitTextToSize(ganttText || "No execution data", 180);
    doc.setFontSize(9);
    doc.text(lines, 14, afterMetrics + 16);

    doc.save(`simulation-report-${d.algorithm.toLowerCase()}.pdf`);
    toast.success("PDF report downloaded.");
  }

  function exportCsv() {
    const d = ensureDetail();
    if (!d) return;
    const rows: string[] = [];
    rows.push("Section,Process,Arrival,Burst,Priority,Completion,Turnaround,Waiting,Response,Start,End,IsIdle");
    for (const p of d.processes) {
      rows.push(["Input", p.processId, p.arrivalTime, p.burstTime, p.priority, "", "", "", "", "", "", ""].map(csvEscape).join(","));
    }
    for (const p of d.processResults) {
      rows.push(["Result", p.processId, p.arrivalTime, p.burstTime, p.priority, p.completionTime, p.turnaroundTime, p.waitingTime, p.responseTime, "", "", ""].map(csvEscape).join(","));
    }
    for (const s of d.ganttChart) {
      rows.push(["Gantt", s.processId, "", "", "", "", "", "", "", s.startTime, s.endTime, s.isIdle].map(csvEscape).join(","));
    }
    rows.push("");
    rows.push("Metric,Value");
    rows.push(["Algorithm", d.algorithmDisplayName || d.algorithm].map(csvEscape).join(","));
    rows.push(["Average Waiting Time", d.averageWaitingTime].map(csvEscape).join(","));
    rows.push(["Average Turnaround Time", d.averageTurnaroundTime].map(csvEscape).join(","));
    rows.push(["Average Response Time", d.averageResponseTime].map(csvEscape).join(","));
    rows.push(["CPU Utilization", d.cpuUtilization].map(csvEscape).join(","));
    rows.push(["Throughput", d.throughput].map(csvEscape).join(","));
    rows.push(["Context Switches", d.contextSwitches].map(csvEscape).join(","));

    downloadBlob(rows.join("\n"), `simulation-${d.algorithm.toLowerCase()}.csv`, "text/csv;charset=utf-8;");
    toast.success("CSV exported.");
  }

  function printSummary() {
    const d = ensureDetail();
    if (!d) return;
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) { toast.error("Popup blocked. Allow popups to print."); return; }
    const gantt = d.ganttChart.map(s => `<span style="display:inline-block;margin:2px;padding:4px 8px;border:1px solid #94a3b8;border-radius:6px">${s.processName} [${s.startTime}-${s.endTime}]</span>`).join(" ");
    win.document.write(`<html><head><title>Simulation Report</title></head><body style="font-family:Arial,sans-serif;padding:24px;color:#0f172a">
      <h1>CPU Scheduling Simulator - Report</h1>
      <p><strong>${d.name}</strong><br/>Algorithm: ${d.algorithmDisplayName || d.algorithm}${d.timeQuantum ? ` (q=${d.timeQuantum})` : ""}<br/>Created: ${new Date(d.createdAt).toLocaleString()}</p>
      <h2>Metrics</h2>
      <ul>
        <li>Average Waiting Time: ${d.averageWaitingTime}</li>
        <li>Average Turnaround Time: ${d.averageTurnaroundTime}</li>
        <li>Average Response Time: ${d.averageResponseTime}</li>
        <li>CPU Utilization: ${d.cpuUtilization}%</li>
        <li>Throughput: ${d.throughput}</li>
        <li>Context Switches: ${d.contextSwitches}</li>
      </ul>
      <h2>Execution Timeline</h2>
      <div>${gantt}</div>
      <script>window.onload=()=>window.print()</script>
    </body></html>`);
    win.document.close();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Outputs"
        title="Reports"
        description="Export real simulation data as PDF or CSV, or open a printable summary. Select a saved simulation or use the last run from the Simulator."
        icon={<FileText size={22} />}
        actions={<Badge tone="cyan">Real exports</Badge>}
      />

      <Card>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="w-full md:max-w-md">
            <label className="block">
              <span className="text-sm font-medium text-cloud">Saved simulation</span>
              <select value={selectedId} onChange={async (e) => { setSelectedId(e.target.value); await loadDetail(e.target.value); }} className="mt-2 w-full h-11 rounded-xl border border-border bg-navy/40 px-3 text-cloud">
                <option value="" className="bg-[#111A2E]">Use last simulator run (session)</option>
                {items.map(i => <option key={i.id} value={i.id} className="bg-[#111A2E]">{i.name} ({i.algorithm})</option>)}
              </select>
            </label>
            <p className="mt-2 text-xs text-cloud-dim">{loadingDetail ? "Loading simulation..." : detail ? `Loaded: ${detail.name}` : "No saved simulation selected. Last simulator run will be used if available."}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportPdf}><FileDown size={16} />Export PDF</Button>
            <Button variant="secondary" onClick={exportCsv}><Table2 size={16} />Export CSV</Button>
            <Button variant="secondary" onClick={printSummary}><Printer size={16} />Print summary</Button>
          </div>
        </div>
      </Card>

      {!listQuery.isLoading && items.length === 0 && !sessionStorage.getItem("cpu-sim:lastResult") ? (
        <EmptyState icon={<FileText size={24} />} title="No report data available" description="Run and save a simulation first, then come back here to export PDF/CSV reports." />
      ) : (
        <Card>
          <h3 className="text-base font-semibold text-cloud">What gets exported</h3>
          <ul className="mt-3 space-y-2 text-sm text-cloud-dim">
            <li>• Process input (arrival, burst, priority)</li>
            <li>• Per-process results (CT, TAT, WT, RT)</li>
            <li>• Overall metrics (averages, CPU utilization, throughput, context switches)</li>
            <li>• Execution timeline / Gantt segments</li>
          </ul>
          <p className="mt-3 text-xs text-cloud-dim">CSV is plain text; Excel may not auto-fit column widths when opening it directly.</p>
        </Card>
      )}
    </div>
  );
}