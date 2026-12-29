import { ScrollText, Server, Palette, Database, Shield, ExternalLink, Calculator } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { Card, CardDescription, CardHeader, CardTitle } from "../components/common/Card";
import { Badge } from "../components/common/Badge";
import { actionLinkClasses } from "../utils/actionStyles";

export function DocumentationPage() {
  const apiBase = import.meta.env.VITE_API_BASE_URL?.toString().trim() || "http://localhost:5246/api";
  const scalarUrl = apiBase.replace(/\/api\/?$/, "") + "/scalar/v1";

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Reference" title="Documentation" description="Project overview, architecture, algorithms, formulas, API reference, and local setup instructions." icon={<ScrollText size={22} />} actions={<Badge tone="cyan">v1</Badge>} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-full"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-muted text-cyan border border-cyan/10"><Palette size={20} /></div><h3 className="mt-4 text-base font-semibold text-cloud">Frontend</h3><ul className="mt-4 space-y-2 text-sm text-cloud-dim">{["React + TypeScript + Vite","Tailwind CSS v4 design system","Motion animations (reduced-motion aware)","React Router + TanStack Query + Axios","Recharts, jsPDF + AutoTable, Sonner"].map(i => <li key={i}>• {i}</li>)}</ul></Card>
        <Card className="h-full"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-muted text-cyan border border-cyan/10"><Server size={20} /></div><h3 className="mt-4 text-base font-semibold text-cloud">Backend</h3><ul className="mt-4 space-y-2 text-sm text-cloud-dim">{["ASP.NET Core Web API (.NET 10)","Clean Architecture (Api/Application/Core/Infrastructure)","Scheduling engine in backend (authoritative)","Serilog, global exception handling, CORS","Scalar OpenAPI reference (dev)"].map(i => <li key={i}>• {i}</li>)}</ul></Card>
        <Card className="h-full"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-muted text-cyan border border-cyan/10"><Database size={20} /></div><h3 className="mt-4 text-base font-semibold text-cloud">Database</h3><ul className="mt-4 space-y-2 text-sm text-cloud-dim">{["MongoDB: CpuSchedulingDB","Collection: simulations","Stores inputs, gantt segments, results, metrics, timestamps","Env-based config (no hardcoded secrets)","History supports search/filter/sort/pagination/delete"].map(i => <li key={i}>• {i}</li>)}</ul></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><div><CardTitle>Algorithms & rules</CardTitle><CardDescription>All calculations are performed by the backend.</CardDescription></div></CardHeader>
          <div className="space-y-3 text-sm text-cloud-dim">
            <p><span className="text-cloud-muted">FCFS:</span> earliest arrival, then process ID.</p>
            <p><span className="text-cloud-muted">SJF (NP):</span> shortest burst among ready, then arrival, then process ID.</p>
            <p><span className="text-cloud-muted">SRTF:</span> shortest remaining time, then arrival, then process ID (preemptive).</p>
            <p><span className="text-cloud-muted">Priority:</span> lower numeric value = higher priority. Ties: arrival then process ID; preemptive mode preserves running process on priority tie.</p>
            <p><span className="text-cloud-muted">Round Robin:</span> FIFO ready queue, respects arrival times and quantum. Newly arrived processes during a slice are enqueued before the preempted process is re-queued.</p>
            <p><span className="text-cloud-muted">Context switches:</span> counted only on transitions between different executing processes (no initial dispatch, no idle-to-process transition).</p>
          </div>
        </Card>

        <Card>
          <CardHeader><div><CardTitle>Formulas</CardTitle><CardDescription>Metrics used by the simulator.</CardDescription></div></CardHeader>
          <div className="space-y-2 text-sm text-cloud-dim">
            {["CT = final completion time of process","TAT = CT - AT","WT = TAT - BT","RT = first CPU start - AT","Avg WT/TAT/RT = sum / n","CPU Utilization = (busy time / total time) × 100","Throughput = completed processes / total time","Context switches = process-to-process transitions"].map(f => (
              <div key={f} className="flex gap-2"><Calculator size={14} className="mt-0.5 text-cyan shrink-0" /><span>{f}</span></div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><div><CardTitle>How to use</CardTitle><CardDescription>Core workflows.</CardDescription></div></CardHeader>
          <ol className="space-y-2 text-sm text-cloud-dim list-decimal pl-5">
            <li>Open <span className="text-cloud-muted">Simulator</span>, add processes (arrival, burst, priority), choose algorithm, and run.</li>
            <li>Review Gantt chart, per-process metrics, and overall metrics. Save the run to MongoDB history.</li>
            <li>Open <span className="text-cloud-muted">Compare</span> to run the same process set across multiple algorithms and view winners/charts.</li>
            <li>Open <span className="text-cloud-muted">History</span> to search/filter/load/delete saved runs.</li>
            <li>Open <span className="text-cloud-muted">Reports</span> to export PDF/CSV or print a summary.</li>
          </ol>
        </Card>

        <Card>
          <CardHeader><div><CardTitle>API & local setup</CardTitle><CardDescription>Run locally and explore endpoints.</CardDescription></div></CardHeader>
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-border bg-navy/40 p-4"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-cloud-dim mb-2">Frontend</p><pre className="text-cloud-muted whitespace-pre-wrap font-mono text-xs leading-6">cd frontend{"\n"}npm install{"\n"}npm run dev</pre></div>
            <div className="rounded-xl border border-border bg-navy/40 p-4"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-cloud-dim mb-2">Backend</p><pre className="text-cloud-muted whitespace-pre-wrap font-mono text-xs leading-6">cd backend{"\n"}dotnet run --project src/CpuScheduling.Api/CpuScheduling.Api.csproj</pre></div>
            <div className="rounded-xl border border-border bg-white/[0.02] p-4">
              <p className="text-sm font-medium text-cloud">Key endpoints</p>
              <p className="mt-1 text-xs text-cloud-dim font-mono">POST {apiBase}/scheduling/run</p>
              <p className="mt-1 text-xs text-cloud-dim font-mono">POST {apiBase}/scheduling/compare</p>
              <p className="mt-1 text-xs text-cloud-dim font-mono">GET/POST/DELETE {apiBase}/simulations</p>
              <p className="mt-1 text-xs text-cloud-dim font-mono">GET {apiBase}/ai/status</p>
              <p className="mt-1 text-xs text-cloud-dim font-mono">POST {apiBase}/ai/chat | /explain | /analyze | /quiz</p>
              <a href={scalarUrl} target="_blank" rel="noreferrer" className={actionLinkClasses}>Open Scalar <ExternalLink size={15} /></a>
            </div>
            <div className="flex gap-3 rounded-xl border border-border bg-navy/30 p-4 text-sm text-cloud-dim"><Shield size={16} className="mt-0.5 shrink-0 text-cyan" /><p className="leading-6">Use environment variables/appsettings for MongoDB. Frontend uses <span className="text-cloud-muted font-mono">VITE_API_BASE_URL</span>. The Project Help Chatbot is fully offline and rule-based (no external AI API, no API key, no internet required). No real secrets are committed.</p></div>
          </div>
        </Card>
      </div>
    </div>
  );
}