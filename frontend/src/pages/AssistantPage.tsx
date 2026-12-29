import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Send, Sparkles, ShieldCheck, Trash2, Loader2, AlertCircle, BrainCircuit, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "../components/common/PageHeader";
import { Card, CardDescription, CardHeader, CardTitle } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { Badge } from "../components/common/Badge";
import { aiService, type AiChatMessage, type AiQuizResponse } from "../services/aiService";
import { cn } from "../utils/cn";

const suggestions = [
  "What is the difference between SJF and SRTF?",
  "When should I use Round Robin?",
  "How is average waiting time calculated?",
  "Why can priority scheduling cause starvation?",
  "How do I compare algorithms in this simulator?",
  "How do I read the Gantt chart?",
];

type PendingExplain = { type: "explain"; label: string; payload: unknown } | { type: "analyze"; label: string; payload: unknown };

export function AssistantPage() {
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<AiChatMessage[]>([
    { role: "assistant", content: "Hi! I'm the Project Help Chatbot for this CPU Scheduling Simulator. I can help with the six scheduling algorithms, process management, simulation controls, Gantt charts, metrics, comparisons, reports, and the Learning Center. Ask a project-related question to get started." },
  ]);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [inputHint, setInputHint] = useState("");
  const [pending, setPending] = useState<PendingExplain | null>(() => {
    try {
      const raw = sessionStorage.getItem("cpu-sim:ai-context");
      if (!raw) return null;
      sessionStorage.removeItem("cpu-sim:ai-context");
      const parsed = JSON.parse(raw) as PendingExplain;
      if (parsed?.type && parsed?.payload) return parsed;
    } catch { /* ignore */ }
    return null;
  });
  const listRef = useRef<HTMLDivElement | null>(null);

  const statusQuery = useQuery({ queryKey: ["ai-status"], queryFn: aiService.status, retry: 0 });

  // Quiz state
  const [topic, setTopic] = useState("CPU scheduling fundamentals");
  const [difficulty, setDifficulty] = useState("medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [quiz, setQuiz] = useState<AiQuizResponse | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [history, sending]);

  const configured = statusQuery.data?.configured ?? false;

  async function send(text?: string) {
    const content = (text ?? message).trim();
    if (!content) {
      setInputHint("Enter a project-related question before sending.");
      return;
    }
    if (sending) return;
    if (!configured) { toast.error("Chatbot is unavailable.", { description: statusQuery.data?.message }); return; }
    setChatError(null);
    setInputHint("");
    setMessage("");
    const nextHistory: AiChatMessage[] = [...history, { role: "user", content }];
    setHistory(nextHistory);
    setSending(true);
    try {
      const res = await aiService.chat(content, nextHistory.filter(m => !(m.role === "assistant" && m.content.startsWith("Hi! I'm the Project Help Chatbot"))).slice(-12));
      setHistory(h => [...h, { role: "assistant", content: res.reply }]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Chatbot request failed.";
      setChatError(msg);
      setHistory(h => [...h, { role: "assistant", content: `I couldn't complete that request. ${msg}` }]);
    } finally {
      setSending(false);
    }
  }

  async function runPending() {
    if (!pending || sending) return;
    if (!configured) { toast.error("Chatbot is unavailable.", { description: statusQuery.data?.message }); return; }
    setChatError(null);
    const label = pending.type === "explain" ? "Explain this simulation result" : "Analyze this algorithm comparison";
    const nextHistory: AiChatMessage[] = [...history, { role: "user", content: `[Requested] ${label}: ${pending.label}` }];
    setHistory(nextHistory);
    setSending(true);
    try {
      const res = pending.type === "explain"
        ? await aiService.explain(pending.payload as never)
        : await aiService.analyze(pending.payload as never);
      setHistory(h => [...h, { role: "assistant", content: res.reply }]);
      setPending(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Chatbot request failed.";
      setChatError(msg);
      setHistory(h => [...h, { role: "assistant", content: `I couldn't complete that request. ${msg}` }]);
    } finally {
      setSending(false);
    }
  }

  async function generateQuiz() {
    if (!configured) { toast.error("Project Help Chatbot is unavailable.", { description: statusQuery.data?.message }); return; }
    setQuizLoading(true);
    setQuizError(null);
    setQuizAnswers({});
    try {
      const q = await aiService.quiz({ topic, difficulty, questionCount });
      setQuiz(q);
      toast.success("Quiz generated.");
    } catch (e) {
      setQuizError(e instanceof Error ? e.message : "Failed to generate quiz.");
    } finally {
      setQuizLoading(false);
    }
  }

  const quizScore = useMemo(() => {
    if (!quiz) return 0;
    return quiz.questions.reduce((acc, q, i) => acc + (quizAnswers[i] === q.correctOptionIndex ? 1 : 0), 0);
  }, [quiz, quizAnswers]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Guidance"
        title="Project Help Chatbot"
        description="Get offline, rule-based help for CPU scheduling algorithms, simulation controls, Gantt charts, metrics, comparisons, reports, and the Learning Center. No API key or internet connection required."
        icon={<Bot size={22} />}
        actions={
          statusQuery.isLoading ? <Badge tone="neutral">Checking chatbot...</Badge>
          : configured ? <Badge tone="success">Offline chatbot ready</Badge>
          : <Badge tone="warning">Chatbot unavailable</Badge>
        }
      />

      {!statusQuery.isLoading && !configured && (
        <Card className="border-amber-400/20 bg-amber-400/[0.04]">
          <div className="flex gap-3">
            <AlertCircle size={18} className="text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-cloud">Project Help Chatbot is unavailable</p>
              <p className="mt-1 text-sm text-cloud-dim leading-6">{statusQuery.data?.message || "The offline chatbot could not be loaded. The rest of the app continues to work normally."}</p>
            </div>
          </div>
        </Card>
      )}

      {pending && (
        <Card className="border-cyan/20 bg-cyan-muted/30">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-cloud">Simulation context ready</p>
              <p className="text-sm text-cloud-dim mt-1">{pending.type === "explain" ? "Explain this simulation: " : "Analyze this comparison: "}{pending.label}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={runPending} disabled={!configured || sending}><Sparkles size={15} />{sending ? "Generating..." : "Generate explanation"}</Button>
              <Button size="sm" variant="ghost" onClick={() => setPending(null)}>Dismiss</Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <Card className="flex flex-col min-h-[560px]">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-muted text-cyan border border-cyan/10">
                <Bot size={18} />
              </div>
              <div>
                <CardTitle>Scheduling Assistant</CardTitle>
                <CardDescription>Offline, rule-based answers grounded in this project's CPU scheduling features.</CardDescription>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setHistory([history[0]]); setChatError(null); }} className="text-cloud-dim">
              <Trash2 size={14} />Clear
            </Button>
          </CardHeader>

          <div ref={listRef} className="flex-1 py-5 space-y-4 overflow-y-auto max-h-[420px] pr-1">
            {history.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "max-w-2xl"}`}>
                {m.role === "assistant" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-muted text-cyan"><Sparkles size={15} /></div>
                )}
                <div className={`rounded-2xl px-4 py-3 text-sm leading-7 whitespace-pre-wrap ${m.role === "user" ? "bg-cyan/15 border border-cyan/20 text-cloud max-w-[85%] rounded-tr-md" : "border border-border bg-white/[0.03] text-cloud-muted rounded-tl-md"}`}>
                  {m.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex gap-3 max-w-2xl">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-muted text-cyan"><Loader2 size={15} className="animate-spin" /></div>
                <div className="rounded-2xl rounded-tl-md border border-border bg-white/[0.03] px-4 py-3 text-sm text-cloud-dim">Thinking...</div>
              </div>
            )}
          </div>

          <div className="border-t border-border pt-4">
            {chatError && <p className="mb-3 text-xs text-red-300">{chatError}</p>}
            <div className="flex flex-wrap gap-2 mb-3">
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => { setMessage(s); }}
                  className="text-left text-xs px-3 py-2 rounded-xl border border-border bg-navy/30 text-cloud-muted hover:text-cloud hover:border-border-strong hover:bg-white/[0.04] transition-colors">
                  {s}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
              <label className="flex-1 min-w-0">
                <span className="sr-only">Message the assistant</span>
                <textarea value={message} onChange={(e) => { setMessage(e.target.value); if (e.target.value.trim()) setInputHint(""); }} rows={2}
                  placeholder={configured ? "Ask a project question (algorithms, metrics, Gantt chart, compare, reports...)" : "Chatbot is currently unavailable"}
                  aria-invalid={Boolean(inputHint)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
                  className="w-full h-[72px] rounded-xl border border-border bg-navy/40 px-4 py-3 text-sm text-cloud placeholder:text-cloud-dim/70 focus:border-cyan/50 focus:outline-none resize-none" />
              </label>
              <Button onClick={() => void send()} disabled={sending || !configured || !message.trim()}
                aria-label="Send message"
                className="h-11 w-full sm:h-[72px] sm:w-[72px] sm:self-end sm:px-0 shrink-0">
                <Send size={17} /><span className="sm:hidden">Send message</span>
              </Button>
            </div>
            {inputHint ? (
              <p role="status" aria-live="polite" className="mt-2 text-xs text-warning">{inputHint}</p>
            ) : (
              <p className="mt-3 text-xs text-cloud-dim">Responses are generated locally by an offline rule-based chatbot. Simulation calculations shown by the app remain the source of truth.</p>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div><CardTitle>What the chatbot can help with</CardTitle><CardDescription>Focused on this CPU Scheduling Simulator project.</CardDescription></div>
            </CardHeader>
            <ul className="space-y-3 text-sm text-cloud-dim">
              {[
                "Explain the six scheduling algorithms step by step.",
                "Explain your actual simulation result (use 'Explain with AI' in Simulator).",
                "Analyze real comparison outcomes (use 'Analyze with AI' in Compare).",
                "Clarify metrics like WT, TAT, RT, CPU utilization, throughput.",
                "Guide you through process input, Gantt charts, reports, and Learning Center.",
              ].map((item) => (
                <li key={item} className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cyan shrink-0" /><span className="leading-6">{item}</span></li>
              ))}
            </ul>
          </Card>

          <Card className="bg-white/[0.02]">
            <div className="flex gap-3">
              <ShieldCheck size={18} className="text-cyan shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-cloud">Offline & project-scoped</h3>
                <p className="mt-2 text-sm leading-6 text-cloud-dim">This chatbot runs locally with rule-based project knowledge (no external API, no key, no internet). For unknown or unrelated questions, it will tell you it only supports CPU Scheduling Simulator guidance.</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-start">
          <div>
            <CardTitle className="flex items-center gap-2"><BrainCircuit size={18} className="text-cyan" />Practice Quiz Generator</CardTitle>
            <CardDescription>Generate a local CPU scheduling quiz from a built-in question bank (offline). Questions and answers are shown instantly.</CardDescription>
          </div>
          {quiz && <Badge tone="cyan">Score {quizScore}/{quiz.questions.length}</Badge>}
        </CardHeader>

        <div className="grid gap-3 sm:grid-cols-4">
          <label className="block sm:col-span-2">
            <span className="text-sm text-cloud-muted">Topic</span>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} className="mt-2 w-full h-10 rounded-xl border border-border bg-navy/40 px-3 text-sm text-cloud" placeholder="e.g. Round Robin, SRTF, CPU scheduling metrics" />
          </label>
          <label className="block">
            <span className="text-sm text-cloud-muted">Difficulty</span>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="mt-2 w-full h-10 rounded-xl border border-border bg-navy/40 px-3 text-sm text-cloud">
              <option value="easy" className="bg-[#111A2E]">Easy</option>
              <option value="medium" className="bg-[#111A2E]">Medium</option>
              <option value="hard" className="bg-[#111A2E]">Hard</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-cloud-muted">Questions</span>
            <select value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} className="mt-2 w-full h-10 rounded-xl border border-border bg-navy/40 px-3 text-sm text-cloud">
              {[3,4,5,6,8].map(n => <option key={n} value={n} className="bg-[#111A2E]">{n}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => void generateQuiz()} disabled={quizLoading || !configured}><Sparkles size={15} />{quizLoading ? "Generating quiz..." : "Generate quiz"}</Button>
          {quiz && <Button variant="secondary" onClick={() => { setQuizAnswers({}); }}>Restart answers</Button>}
          {quiz && <Button variant="ghost" onClick={() => { setQuiz(null); setQuizAnswers({}); setQuizError(null); }}>Clear quiz</Button>}
        </div>

        {quizError && <p className="mt-4 text-sm text-red-300">{quizError}</p>}
        {!configured && <p className="mt-4 text-sm text-cloud-dim">Quiz generation is unavailable right now.</p>}

        {quiz && (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-cloud-muted">Topic: <span className="text-cloud">{quiz.topic}</span> · Difficulty: <span className="text-cloud capitalize">{quiz.difficulty}</span></p>
            {quiz.questions.map((q, qi) => {
              const chosen = quizAnswers[qi];
              const answered = chosen !== undefined;
              return (
                <div key={qi} className="rounded-xl border border-border bg-navy/20 p-4">
                  <p className="text-sm font-medium text-cloud">{qi + 1}. {q.question}</p>
                  <div className="mt-3 grid gap-2">
                    {q.options.map((opt, oi) => {
                      const isChosen = chosen === oi;
                      const isCorrect = q.correctOptionIndex === oi;
                      let cls = "border-border bg-white/[0.02] text-cloud-muted hover:text-cloud";
                      let radioCls = "border-border-strong bg-navy/40";
                      let dotCls = "";
                      if (answered && isCorrect) {
                        cls = "border-emerald-400/30 bg-emerald-400/10 text-emerald-100";
                        radioCls = "border-emerald-400 bg-emerald-400/30";
                        dotCls = "bg-emerald-300";
                      } else if (answered && isChosen && !isCorrect) {
                        cls = "border-red-400/30 bg-red-400/10 text-red-100";
                        radioCls = "border-red-400 bg-red-400/30";
                        dotCls = "bg-red-300";
                      } else if (isChosen) {
                        cls = "border-cyan/40 bg-cyan-muted text-cloud";
                        radioCls = "border-cyan bg-cyan/30";
                        dotCls = "bg-cyan";
                      }
                      return (
                        <button key={oi} type="button" disabled={answered} onClick={() => setQuizAnswers(a => ({ ...a, [qi]: oi }))}
                          className={cn("flex items-center gap-3 text-left rounded-lg border px-3 py-2.5 text-sm transition-colors disabled:cursor-default", cls)}>
                          <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full border", radioCls)}>
                            {dotCls && <span className={cn("h-1.5 w-1.5 rounded-full", dotCls)} />}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <div className={`mt-3 flex gap-2 text-xs ${chosen === q.correctOptionIndex ? "text-emerald-300" : "text-amber-300"}`}>
                      {chosen === q.correctOptionIndex ? <CheckCircle2 size={14} className="shrink-0 mt-0.5" /> : <XCircle size={14} className="shrink-0 mt-0.5" />}
                      <span><span className="font-medium">{chosen === q.correctOptionIndex ? "Correct." : "Not quite."}</span> {q.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
