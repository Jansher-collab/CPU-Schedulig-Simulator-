import { useMemo, useState } from "react";
import { BookOpen, Clock, ArrowRightLeft, CheckCircle2, XCircle, PlayCircle } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { Card, CardDescription, CardHeader, CardTitle } from "../components/common/Card";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { cn } from "../utils/cn";

const algorithms = [
  { name: "FCFS", type: "Non-preemptive", def: "Runs processes in arrival order.", pros: ["Simple", "Fair by arrival"], cons: ["Convoy effect", "Poor for short jobs"], use: "Batch systems / simple workloads" },
  { name: "SJF", type: "Non-preemptive", def: "Picks the ready process with the smallest burst time.", pros: ["Low average waiting time"], cons: ["Needs burst estimates", "Starvation possible"], use: "When burst times are known" },
  { name: "SRTF", type: "Preemptive", def: "Preemptive SJF: switches to a process with shorter remaining time.", pros: ["Very good average waiting"], cons: ["More context switches", "Starvation possible"], use: "Interactive systems needing responsiveness" },
  { name: "Priority (NP)", type: "Non-preemptive", def: "Runs highest-priority ready process (lower number = higher priority).", pros: ["Important tasks first"], cons: ["Starvation", "Priority tuning needed"], use: "Systems with clear task importance" },
  { name: "Priority (P)", type: "Preemptive", def: "Preemptive priority scheduling; higher-priority arrivals can interrupt.", pros: ["Responsive to urgent tasks"], cons: ["More overhead", "Starvation"], use: "Real-time/priority-driven workloads" },
  { name: "Round Robin", type: "Preemptive", def: "Each process gets a fixed time quantum in FIFO rotation.", pros: ["Fair time sharing", "Good response time"], cons: ["Quantum choice matters", "More context switches"], use: "Time-sharing systems" },
];

const demoSteps = [
  { title: "Ready queue", text: "P1 arrives at 0 (burst 5), P2 at 1 (burst 3), P3 at 2 (burst 2). All enter the ready queue." },
  { title: "FCFS decision", text: "FCFS picks the earliest arrival: P1 runs first from 0 to 5." },
  { title: "Next process", text: "After P1 completes, P2 (arrived 1) runs 5 to 8, then P3 runs 8 to 10." },
  { title: "Metrics", text: "Waiting times: P1=0, P2=4, P3=6. Average waiting time = (0+4+6)/3 = 3.33." },
];

const quiz = [
  { q: "Turnaround time formula?", options: ["CT - AT", "TAT - BT", "BT - AT"], answer: 0, explain: "Turnaround Time = Completion Time - Arrival Time." },
  { q: "Which algorithm is preemptive?", options: ["FCFS", "SJF (non-preemptive)", "SRTF"], answer: 2, explain: "SRTF is the preemptive form of shortest job scheduling." },
  { q: "In Round Robin, a very large quantum behaves most like...", options: ["FCFS", "SRTF", "Priority"], answer: 0, explain: "A very large quantum means processes usually finish before being preempted, similar to FCFS order." },
];

export function LearningCenterPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const score = useMemo(() => quiz.reduce((acc, q, i) => acc + (answers[i] === q.answer ? 1 : 0), 0), [answers]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Learn" title="Learning Center" description="Understand CPU scheduling fundamentals, compare algorithms, and practice with a guided example and quick knowledge checks." icon={<BookOpen size={22} />} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { title: "CPU Scheduling", icon: BookOpen, text: "The OS decides which ready process gets CPU time to improve responsiveness and utilization." },
          { title: "Key times", icon: Clock, text: "Arrival (AT), Burst (BT), Completion (CT), Turnaround (TAT=CT-AT), Waiting (WT=TAT-BT), Response (first start-AT)." },
          { title: "Preemptive vs not", icon: ArrowRightLeft, text: "Preemptive can interrupt a running process; non-preemptive lets it run until completion/block." },
          { title: "Context switching", icon: PlayCircle, text: "Switching CPU from one process to another has overhead; fewer switches are often better." },
        ].map((c) => { const Icon = c.icon; return (
          <Card key={c.title} className="h-full"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-muted text-cyan border border-cyan/10"><Icon size={18} /></div><h3 className="mt-4 text-base font-semibold text-cloud">{c.title}</h3><p className="mt-2 text-sm leading-6 text-cloud-dim">{c.text}</p></Card>
        ); })}
      </div>

      <div>
        <div className="mb-4"><h2 className="text-lg font-semibold text-cloud">Algorithms at a glance</h2><p className="text-sm text-cloud-dim mt-1">Definitions, trade-offs, and use cases.</p></div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {algorithms.map((a) => (
            <Card key={a.name} className="h-full">
              <CardHeader className="mb-2"><div><CardTitle>{a.name}</CardTitle><CardDescription className="mt-1">{a.type}</CardDescription></div><Badge tone={a.type === "Preemptive" ? "cyan" : "neutral"}>{a.type === "Preemptive" ? "Preemptive" : "Non-preemptive"}</Badge></CardHeader>
              <p className="text-sm leading-6 text-cloud-dim">{a.def}</p>
              <div className="mt-3 text-xs text-cloud-dim space-y-1"><p><span className="text-cloud-muted">Pros:</span> {a.pros.join(", ")}</p><p><span className="text-cloud-muted">Cons:</span> {a.cons.join(", ")}</p><p><span className="text-cloud-muted">Use when:</span> {a.use}</p></div>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><div><CardTitle>Step-by-step example (FCFS)</CardTitle><CardDescription>Walk through a small scheduling example.</CardDescription></div><Badge tone="neutral">Step {step + 1}/{demoSteps.length}</Badge></CardHeader>
          <div className="rounded-xl border border-border bg-navy/30 p-4 min-h-[120px]">
            <p className="text-sm font-semibold text-cloud">{demoSteps[step].title}</p>
            <p className="mt-2 text-sm leading-7 text-cloud-dim">{demoSteps[step].text}</p>
          </div>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}
              className="disabled:border-border-strong disabled:hover:border-border-strong">Previous</Button>
            <Button size="sm" onClick={() => setStep(s => Math.min(demoSteps.length - 1, s + 1))} disabled={step === demoSteps.length - 1}
              className="disabled:border-border-strong disabled:hover:border-border-strong">Next step</Button>
          </div>
        </Card>

        <Card>
          <CardHeader><div><CardTitle>Knowledge check</CardTitle><CardDescription>Quick check (not graded, just for learning).</CardDescription></div><Badge tone="cyan">Score {score}/{quiz.length}</Badge></CardHeader>
          <div className="space-y-4">
            {quiz.map((q, qi) => (
              <div key={qi} className="rounded-xl border border-border bg-navy/20 p-4">
                <p className="text-sm font-medium text-cloud">{qi + 1}. {q.q}</p>
                <div className="mt-2 grid gap-2">
                  {q.options.map((opt, oi) => {
                    const chosen = answers[qi] === oi;
                    const isCorrect = q.answer === oi;
                    const answered = answers[qi] !== undefined;
                    let cls = "border-border bg-white/[0.02] text-cloud-muted hover:text-cloud";
                    if (answered && isCorrect) cls = "border-emerald-400/30 bg-emerald-400/10 text-emerald-100";
                    else if (answered && chosen) cls = "border-red-400/30 bg-red-400/10 text-red-100";
                    else if (chosen) cls = "border-cyan/40 bg-cyan-muted text-cloud";
                    const filled = chosen || (answered && isCorrect);
                    return (
                      <button key={oi} type="button" onClick={() => setAnswers(a => ({ ...a, [qi]: oi }))}
                        className={cn("flex items-center gap-3 text-left rounded-lg border px-3 py-2 text-sm transition-colors", cls)}>
                        <span className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                          answered && isCorrect ? "border-emerald-400 bg-emerald-400/30"
                            : answered && chosen ? "border-red-400 bg-red-400/30"
                            : chosen ? "border-cyan bg-cyan/30"
                            : "border-border-strong bg-navy/40"
                        )}>
                          {filled && <span className={cn("h-1.5 w-1.5 rounded-full", answered && isCorrect ? "bg-emerald-300" : answered && chosen ? "bg-red-300" : "bg-cyan")} />}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {answers[qi] !== undefined && (
                  <div className={`mt-3 flex gap-2 text-xs ${answers[qi] === q.answer ? "text-emerald-300" : "text-amber-300"}`}>
                    {answers[qi] === q.answer ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    <span>{q.explain}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}