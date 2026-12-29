using System.Text;
using System.Text.RegularExpressions;
using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Interfaces;

namespace CpuScheduling.Infrastructure.Services;

/// <summary>
/// Offline, rule-based Project Help Chatbot. No external APIs, keys, or network calls.
/// </summary>
public class AiAssistantService : IAiAssistantService
{
    private const string ModelName = "offline-project-help-chatbot";
    private const string ScopeMessage =
        "I can only help with the CPU Scheduling Simulator project. " +
        "Ask about the six scheduling algorithms (FCFS, SJF, SRTF, Priority Non-Preemptive, Priority Preemptive, Round Robin), " +
        "process management, simulation controls, Gantt charts, scheduling metrics, comparison features, reports/exports, history, or the Learning Center/Documentation.";

    public AiStatusDto GetStatus()
    {
        return new AiStatusDto(
            true,
            ModelName,
            "Offline Project Help Chatbot is ready. No API key or internet connection is required."
        );
    }

    public Task<AiChatResponseDto> ChatAsync(AiChatRequestDto request, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var message = (request.Message ?? string.Empty).Trim();
        if (message.Length == 0)
            throw new ArgumentException("Message is required.");
        if (message.Length > 2000)
            throw new ArgumentException("Message is too long (max 2000 characters).");

        _ = request.History; // accepted for contract compatibility; local matching uses the current message.
        var reply = BuildChatReply(message);
        return Task.FromResult(new AiChatResponseDto(reply, ModelName, DateTime.UtcNow));
    }

    public Task<AiChatResponseDto> ExplainSimulationAsync(AiExplainRequestDto request, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (request.Result is null) throw new ArgumentException("Simulation result is required.");
        var reply = BuildSimulationExplanation(request.Result);
        return Task.FromResult(new AiChatResponseDto(reply, ModelName, DateTime.UtcNow));
    }

    public Task<AiChatResponseDto> AnalyzeComparisonAsync(AiAnalysisRequestDto request, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (request.Comparison is null) throw new ArgumentException("Comparison data is required.");
        var reply = BuildComparisonAnalysis(request.Comparison);
        return Task.FromResult(new AiChatResponseDto(reply, ModelName, DateTime.UtcNow));
    }

    public Task<AiQuizResponseDto> GenerateQuizAsync(AiQuizRequestDto request, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var topic = string.IsNullOrWhiteSpace(request.Topic) ? "CPU scheduling fundamentals" : request.Topic.Trim();
        if (topic.Length > 80) throw new ArgumentException("Quiz topic is too long (max 80 characters).");
        var difficulty = NormalizeDifficulty(request.Difficulty);
        var count = Math.Clamp(request.QuestionCount <= 0 ? 5 : request.QuestionCount, 3, 10);

        var questions = QuizBank.BuildQuiz(topic, difficulty, count);
        return Task.FromResult(new AiQuizResponseDto(topic, difficulty, questions));
    }

    private static string BuildChatReply(string message)
    {
        var text = Normalize(message);

        if (IsGreeting(text) || ContainsAny(text, "help", "what can you do", "how can you help", "who are you", "suggest", "guide"))
        {
            return "I am the Project Help Chatbot for the CPU Scheduling Simulator (offline, rule-based).\n" +
                   "I can help with:\n" +
                   "- The 6 scheduling algorithms: FCFS, SJF, SRTF, Priority (Non-Preemptive), Priority (Preemptive), and Round Robin\n" +
                   "- Process management (PID, arrival time, burst time, priority)\n" +
                   "- Simulation controls (algorithm selection, time quantum, run/reset/save)\n" +
                   "- Gantt chart and execution timeline\n" +
                   "- Scheduling metrics (waiting, turnaround, response, CPU utilization, throughput, context switches)\n" +
                   "- Comparison features and winners\n" +
                   "- Reports/exports (PDF/CSV) and History\n" +
                   "- Learning Center and Documentation\n\n" +
                   "Suggested questions:\n" +
                   "1. What is the difference between SJF and SRTF?\n" +
                   "2. How does Round Robin use the time quantum?\n" +
                   "3. How is average waiting time calculated?\n" +
                   "4. How do I compare algorithms in this simulator?";
        }

        if (IsUnrelated(text))
            return ScopeMessage;

        var matches = new List<string>();

        if (ContainsAny(text, "fcfs", "first come first served", "first come first serve"))
            matches.Add(Knowledge.Fcfs);
        if (ContainsAny(text, "srtf", "shortest remaining", "preemptive sjf"))
            matches.Add(Knowledge.Srtf);
        else if (ContainsAny(text, "sjf", "shortest job first"))
            matches.Add(Knowledge.Sjf);

        if (ContainsAny(text, "round robin", "rr", "time quantum", "quantum"))
            matches.Add(Knowledge.RoundRobin);

        if (ContainsAny(text, "priority"))
        {
            if (ContainsAny(text, "non preemptive", "nonpreemptive"))
                matches.Add(Knowledge.PriorityNp);
            else if (ContainsAny(text, "preemptive"))
                matches.Add(Knowledge.PriorityP);
            else
                matches.Add(Knowledge.PriorityGeneral);

            if (ContainsAny(text, "starvation", "aging"))
                matches.Add(Knowledge.Starvation);
        }

        if (ContainsAny(text, "starvation", "aging") && !matches.Contains(Knowledge.Starvation))
            matches.Add(Knowledge.Starvation);

        if (ContainsAny(text, "process", "arrival", "burst", "pid", "add process", "delete process", "edit process", "priority value"))
            matches.Add(Knowledge.ProcessManagement);

        if (ContainsAny(text, "simulate", "simulation control", "run simulation", "reset", "algorithm selector", "select algorithm", "time quantum input", "run button"))
            matches.Add(Knowledge.SimulationControls);

        if (ContainsAny(text, "gantt", "timeline", "execution order", "idle", "segment"))
            matches.Add(Knowledge.GanttChart);

        if (ContainsAny(text, "waiting time", "turnaround", "response time", "cpu utilization", "throughput", "context switch", "metric", "average waiting", "average turnaround"))
            matches.Add(Knowledge.Metrics);

        if (ContainsAny(text, "compare", "comparison", "winner", "side by side", "analyze"))
            matches.Add(Knowledge.Comparison);

        if (ContainsAny(text, "report", "export", "pdf", "csv", "download"))
            matches.Add(Knowledge.Reports);

        if (ContainsAny(text, "history", "saved", "save simulation", "load", "delete simulation"))
            matches.Add(Knowledge.History);

        if (ContainsAny(text, "dashboard", "analytics", "stats", "most used"))
            matches.Add(Knowledge.Dashboard);

        if (ContainsAny(text, "learning center", "learn", "tutorial"))
            matches.Add(Knowledge.LearningCenter);

        if (ContainsAny(text, "documentation", "docs", "api endpoint"))
            matches.Add(Knowledge.Documentation);

        if (ContainsAny(text, "best algorithm", "which algorithm", "when should i use", "recommend", "choose algorithm"))
            matches.Add(Knowledge.ChoosingAlgorithm);

        var unique = matches.Distinct().ToList();
        if (unique.Count > 0)
            return string.Join("\n\n", unique.Take(3));

        if (ContainsAny(text, "cpu", "scheduling", "scheduler", "process", "algorithm", "simulator", "os", "operating system", "preemptive", "non preemptive"))
            return "I can help with that project topic, but I need a more specific question. " + ScopeMessage;

        return ScopeMessage;
    }

    private static string BuildSimulationExplanation(SimulationResultDto result)
    {
        if (result.Metrics is null) throw new ArgumentException("Simulation metrics are required.");
        if (result.ProcessResults is null) throw new ArgumentException("Simulation process results are required.");
        if (result.GanttChart is null) throw new ArgumentException("Simulation Gantt chart is required.");

        var m = result.Metrics;
        var sb = new StringBuilder();
        sb.AppendLine($"Algorithm: {result.AlgorithmDisplayName} ({result.Algorithm})");
        if (result.TimeQuantum.HasValue) sb.AppendLine($"Time Quantum: {result.TimeQuantum.Value}");
        sb.AppendLine($"Processes: {result.ProcessResults.Count}");
        sb.AppendLine();
        sb.AppendLine("Execution summary (from actual simulation data):");
        sb.AppendLine($"- Total time: {m.TotalTime} (busy: {m.TotalBusyTime}, idle: {m.TotalIdleTime})");
        sb.AppendLine($"- Average Waiting Time: {m.AverageWaitingTime:F2}");
        sb.AppendLine($"- Average Turnaround Time: {m.AverageTurnaroundTime:F2}");
        sb.AppendLine($"- Average Response Time: {m.AverageResponseTime:F2}");
        sb.AppendLine($"- CPU Utilization: {m.CpuUtilization:F2}%");
        sb.AppendLine($"- Throughput: {m.Throughput:F4} processes/unit time");
        sb.AppendLine($"- Context Switches: {m.ContextSwitches}");
        sb.AppendLine();
        sb.AppendLine("How to read these metrics:");
        sb.AppendLine("- Waiting Time = Turnaround Time - Burst Time.");
        sb.AppendLine("- Turnaround Time = Completion Time - Arrival Time.");
        sb.AppendLine("- Response Time = First CPU start - Arrival Time.");
        sb.AppendLine("- CPU Utilization = (Busy time / Total time) x 100%.");

        if (result.ProcessResults.Count > 0)
        {
            var bestWait = result.ProcessResults.OrderBy(p => p.WaitingTime).ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase).First();
            var worstWait = result.ProcessResults.OrderByDescending(p => p.WaitingTime).ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase).First();
            sb.AppendLine();
            sb.AppendLine("Observed from this run:");
            sb.AppendLine($"- Lowest waiting time: {bestWait.ProcessId} (WT={bestWait.WaitingTime}, TAT={bestWait.TurnaroundTime}, RT={bestWait.ResponseTime}).");
            sb.AppendLine($"- Highest waiting time: {worstWait.ProcessId} (WT={worstWait.WaitingTime}, TAT={worstWait.TurnaroundTime}, RT={worstWait.ResponseTime}).");
            sb.AppendLine(m.TotalIdleTime > 0
                ? $"- The CPU was idle for {m.TotalIdleTime} time unit(s) (visible as IDLE segments in the Gantt chart)."
                : "- No CPU idle time was recorded in this run.");
            sb.AppendLine($"- Context switches recorded: {m.ContextSwitches} (process-to-process switches).");
        }

        sb.AppendLine();
        sb.AppendLine("Algorithm note:");
        sb.AppendLine("- " + AlgorithmBehaviorNote(result.Algorithm));
        sb.AppendLine();
        sb.AppendLine("Tip: Use Compare to run the same process set across multiple algorithms and review winners.");
        return sb.ToString().TrimEnd();
    }

    private static string BuildComparisonAnalysis(CompareResponseDto comparison)
    {
        if (comparison.Results is null) throw new ArgumentException("Comparison results are required.");
        if (comparison.Processes is null) throw new ArgumentException("Comparison processes are required.");

        var sb = new StringBuilder();
        sb.AppendLine("Comparison analysis (from actual computed results):");
        sb.AppendLine($"Processes compared: {comparison.Processes.Count}");
        sb.AppendLine($"Algorithms compared: {comparison.Results.Count}");

        if (comparison.Results.Count == 0)
        {
            sb.AppendLine();
            sb.AppendLine("No algorithm results were provided.");
            return sb.ToString().TrimEnd();
        }

        sb.AppendLine();
        sb.AppendLine("Per-algorithm metrics:");
        foreach (var r in comparison.Results)
        {
            var m = r.Result.Metrics;
            sb.AppendLine($"- {r.AlgorithmDisplayName}: Avg WT={m.AverageWaitingTime:F2}, Avg TAT={m.AverageTurnaroundTime:F2}, Avg RT={m.AverageResponseTime:F2}, CPU={m.CpuUtilization:F2}%, Throughput={m.Throughput:F4}, CS={m.ContextSwitches}");
        }

        var winners = comparison.Winners ?? Array.Empty<MetricWinnerDto>();
        if (winners.Count > 0)
        {
            sb.AppendLine();
            sb.AppendLine("Winners (backend comparison):");
            foreach (var w in winners)
                sb.AppendLine($"- {w.Metric}: {FormatAlgorithmName(w.Algorithm)} ({w.Value:F2})");
        }

        var bestWait = winners.FirstOrDefault(w => w.Metric.Contains("Waiting", StringComparison.OrdinalIgnoreCase));
        var bestTat = winners.FirstOrDefault(w => w.Metric.Contains("Turnaround", StringComparison.OrdinalIgnoreCase));
        var bestRt = winners.FirstOrDefault(w => w.Metric.Contains("Response", StringComparison.OrdinalIgnoreCase));

        sb.AppendLine();
        sb.AppendLine("Interpretation:");
        if (bestWait != null) sb.AppendLine($"- Lowest average waiting time: {FormatAlgorithmName(bestWait.Algorithm)}.");
        if (bestTat != null) sb.AppendLine($"- Lowest average turnaround time: {FormatAlgorithmName(bestTat.Algorithm)}.");
        if (bestRt != null) sb.AppendLine($"- Lowest average response time: {FormatAlgorithmName(bestRt.Algorithm)}.");
        sb.AppendLine("- The best choice depends on your goal (waiting/turnaround efficiency, responsiveness, or overhead/context switches).");
        sb.AppendLine("- These conclusions are based only on the provided comparison input and computed results.");
        return sb.ToString().TrimEnd();
    }

    private static string AlgorithmBehaviorNote(string algorithm)
    {
        return (algorithm ?? string.Empty).ToUpperInvariant() switch
        {
            "FCFS" => "FCFS runs in arrival order (non-preemptive), so long jobs can delay shorter ones (convoy effect).",
            "SJF" => "SJF selects the shortest burst among arrived processes (non-preemptive), often lowering average waiting time.",
            "SRTF" => "SRTF is preemptive SJF; it may preempt for a shorter remaining job, improving responsiveness for short jobs.",
            "PRIORITY_NP" => "Priority (Non-Preemptive) runs the highest-priority arrived process to completion (lower number = higher priority).",
            "PRIORITY_P" => "Priority (Preemptive) can interrupt when a higher-priority process arrives (lower number = higher priority).",
            "RR" => "Round Robin uses a fixed time quantum and FIFO ready queue; it improves fairness but can add context switches.",
            _ => "Algorithm behavior depends on arrivals, bursts, priorities, and (for RR) the time quantum."
        };
    }

    private static string FormatAlgorithmName(string code) => (code ?? string.Empty).ToUpperInvariant() switch
    {
        "FCFS" => "FCFS",
        "SJF" => "SJF",
        "SRTF" => "SRTF",
        "PRIORITY_NP" => "Priority (Non-Preemptive)",
        "PRIORITY_P" => "Priority (Preemptive)",
        "RR" => "Round Robin",
        _ => code ?? string.Empty
    };

    private static string NormalizeDifficulty(string? difficulty)
    {
        var d = (difficulty ?? "medium").Trim().ToLowerInvariant();
        return d is "easy" or "medium" or "hard" ? d : "medium";
    }

    private static string Normalize(string input)
    {
        var lower = (input ?? string.Empty).ToLowerInvariant();
        lower = lower.Replace("-", " ");
        lower = Regex.Replace(lower, @"[^a-z0-9\s_]", " ");
        lower = Regex.Replace(lower, @"\s+", " ").Trim();
        return " " + lower + " ";
    }

    private static bool ContainsAny(string normalizedTextWithPadding, params string[] keywords)
    {
        foreach (var k in keywords)
        {
            var nk = (k ?? string.Empty).ToLowerInvariant().Trim();
            if (nk.Length == 0) continue;
            nk = nk.Replace("-", " ");
            nk = Regex.Replace(nk, @"[^a-z0-9\s_]", " ");
            nk = Regex.Replace(nk, @"\s+", " ").Trim();
            if (nk.Length == 0) continue;

            var needle = " " + nk + " ";
            if (normalizedTextWithPadding.Contains(needle, StringComparison.Ordinal)) return true;
        }
        return false;
    }

    private static bool IsGreeting(string text)
    {
        return Regex.IsMatch(text, @"\b(hi|hello|hey|good morning|good afternoon|good evening)\b", RegexOptions.CultureInvariant);
    }

    private static bool IsUnrelated(string text)
    {
        string[] projectSignals = ["cpu", "scheduling", "scheduler", "schedule", "process", "algorithm", "fcfs", "sjf", "srtf", "round robin", "rr", "priority", "quantum", "gantt", "waiting", "turnaround", "response", "throughput", "utilization", "context switch", "simulation", "simulator", "compare", "comparison", "report", "export", "pdf", "csv", "learning center", "dashboard", "history", "burst", "arrival", "preemptive", "non preemptive", "starvation", "operating system", "os"];
        if (ContainsAny(text, projectSignals)) return false;

        string[] unrelated = ["weather", "joke", "movie", "song", "recipe", "bitcoin", "stock", "politic", "celebrity", "football", "basketball", "travel", "dating", "president", "hack", "chemistry", "physics homework", "math homework"];
        if (ContainsAny(text, unrelated)) return true;

        // Any question that is not recognizably project-related is out of scope for this chatbot.
        return true;
    }

    private static class Knowledge
    {
        public const string Fcfs =
            "FCFS (First Come, First Served):\n- Non-preemptive: once a process starts, it runs until it finishes.\n- Processes are scheduled in arrival order.\n- Simple and fair by arrival time, but long jobs can delay short jobs (convoy effect).\n- In this simulator: deterministic tie-breaking and idle CPU gaps are shown when no process has arrived.";

        public const string Sjf =
            "SJF (Shortest Job First, Non-Preemptive):\n- Selects the arrived process with the smallest burst time.\n- Non-preemptive: the running process finishes before a new selection.\n- Often reduces average waiting time, but needs burst-time knowledge and can starve long jobs.\n- In this simulator: deterministic tie-breaking is used.";

        public const string Srtf =
            "SRTF (Shortest Remaining Time First):\n- Preemptive version of SJF.\n- The process with the smallest remaining burst time runs; new shorter arrivals can preempt.\n- Can improve response/waiting for short jobs but may increase context switches and starve long jobs.\n- In this simulator: deterministic tie-breaking and merged contiguous Gantt segments.";

        public const string PriorityNp =
            "Priority Scheduling (Non-Preemptive):\n- Each process has a priority; highest-priority arrived process is selected.\n- In this simulator, lower priority number = higher priority.\n- Non-preemptive: once started, it runs to completion.\n- Risk: low-priority processes may starve (aging is a common mitigation concept).";

        public const string PriorityP =
            "Priority Scheduling (Preemptive):\n- Lower priority number = higher priority in this simulator.\n- A running process can be interrupted when a higher-priority process arrives.\n- On priority ties, the simulator preserves the running process (avoids unnecessary preemption), then uses deterministic tie rules.\n- Risk: starvation for low-priority processes and more context switches.";

        public const string PriorityGeneral =
            "Priority Scheduling (supported in both modes):\n- Lower priority number = higher priority in this simulator.\n- Non-Preemptive: highest-priority arrived process runs to completion.\n- Preemptive: higher-priority arrivals can preempt the running process.\n- Trade-off: respects importance but may starve low-priority processes (aging is a common mitigation).";

        public const string RoundRobin =
            "Round Robin (RR):\n- Preemptive time-sharing algorithm using a fixed time quantum.\n- Ready processes are served in FIFO order; unfinished processes are re-queued after their quantum.\n- In this simulator: arrivals during a time slice are enqueued before the preempted process is re-queued; idle gaps are handled.\n- Smaller quantum improves responsiveness but increases context switches; larger quantum behaves more like FCFS.";

        public const string ProcessManagement =
            "Process management in this simulator:\n- Each process includes Process ID (e.g., P1), Arrival Time, Burst Time, and Priority.\n- You can add, edit, and remove processes in the Simulator/Compare input tables.\n- Arrival time = when the process becomes ready. Burst time = total CPU time needed. Priority is used by Priority algorithms (lower number = higher priority).\n- Use valid non-negative integers; burst time must be greater than 0.";

        public const string SimulationControls =
            "Simulation controls (Simulator page):\n- Select one of the 6 supported algorithms.\n- Enter process rows (PID, arrival, burst, priority).\n- For Round Robin, set a Time Quantum (required).\n- Click Run Simulation to compute results via the backend. Use Reset to restore defaults.\n- After running, you can save the simulation and view the Gantt chart, metrics, and process table.";

        public const string GanttChart =
            "Gantt chart:\n- Shows the CPU execution timeline as ordered segments (process or IDLE) with start/end times.\n- Use it to see execution order, preemptions, and idle gaps.\n- Contiguous segments of the same process are merged for readability.\n- In this simulator, the Gantt chart comes from backend-computed scheduling results.";

        public const string Metrics =
            "Scheduling metrics used in this simulator:\n- Waiting Time (WT) = Turnaround Time - Burst Time.\n- Turnaround Time (TAT) = Completion Time - Arrival Time.\n- Response Time (RT) = First CPU start time - Arrival Time.\n- CPU Utilization = (Total busy time / Total time) x 100%.\n- Throughput = Number of completed processes / Total time.\n- Context Switches = process-to-process switches (idle transitions are not counted as process switches).";

        public const string Comparison =
            "Comparison feature:\n- Compare multiple algorithms on the same process input set (same arrivals/bursts/priorities).\n- Select algorithms, set Round Robin time quantum (if RR is included), then run comparison.\n- The backend computes each algorithm and returns metrics and winners for waiting/turnaround/response/utilization/throughput/context switches.\n- Use Analyze for a rule-based summary of the actual comparison results.";

        public const string Reports =
            "Reports/Exports:\n- The Reports page generates PDF and CSV exports from real simulation data.\n- Exports include simulation details, process inputs/results, metrics, and timeline/Gantt information as available.\n- Run or save simulations first, then export from Reports.";

        public const string History =
            "History:\n- Saved simulations are stored in MongoDB and can be listed, searched/filtered/sorted, viewed, loaded into Simulator, or deleted.\n- Use History to revisit previous runs.\n- 'Explain with AI' from History opens the Assistant with context for a rule-based explanation of that saved simulation.";

        public const string Dashboard =
            "Dashboard:\n- Shows real analytics from saved simulation data (totals, averages, most-used algorithm, recent activity/usage).\n- If no simulations are saved yet, dashboard stats remain empty/zero accordingly.\n- Run and save simulations to populate dashboard insights.";

        public const string LearningCenter =
            "Learning Center:\n- Provides educational content for CPU scheduling concepts and all six algorithms supported by this simulator.\n- Use it to learn when to use FCFS, SJF, SRTF, Priority (NP/P), and Round Robin, and how metrics are calculated.\n- The Learning Center aligns with the simulator's backend scheduling rules.";

        public const string Documentation =
            "Documentation page:\n- Contains project overview, setup guidance, architecture notes, and API/configuration references.\n- The project includes scheduling, simulation-history, and project-help chatbot endpoints.\n- The chatbot is offline and rule-based (no external AI API, no API key, no internet required).";

        public const string ChoosingAlgorithm =
            "Choosing an algorithm (general guidance):\n- FCFS: simplest; fair by arrival but can suffer convoy effect.\n- SJF/SRTF: good for reducing average waiting time when burst times are known; SRTF is preemptive and more responsive.\n- Priority: use when importance matters; watch for starvation of low-priority processes.\n- Round Robin: good for time-sharing/fairness and response; tune quantum carefully (too small = overhead, too large = FCFS-like).\n- Use the Compare page on your actual workload to make a data-driven choice.";

        public const string Starvation =
            "Starvation:\n- Starvation happens when a process waits a long time because others keep getting scheduled first.\n- It can occur in SJF/SRTF (long jobs) and Priority scheduling (low-priority jobs).\n- A common mitigation is aging (gradually increasing a waiting process's priority). This simulator demonstrates priority/SJF behavior; aging is a concept to understand, not a separate scheduler setting.";
    }
}

internal static class QuizBank
{
    public static IReadOnlyList<AiQuizQuestionDto> BuildQuiz(string topic, string difficulty, int count)
    {
        var all = GetQuestions();
        var topicNorm = (topic ?? string.Empty).Trim().ToLowerInvariant();

        var filtered = all.Where(q => MatchesTopic(q, topicNorm)).ToList();
        if (filtered.Count < count)
        {
            filtered = all.Where(q => q.Topics.Contains("cpu") || q.Topics.Contains("scheduling") || q.Topics.Contains("algorithms") || q.Topics.Contains("metrics")).ToList();
        }

        var preferred = filtered.Where(q => q.Difficulty == difficulty).ToList();
        var others = filtered.Where(q => q.Difficulty != difficulty).ToList();
        var ordered = preferred.Concat(others)
            .GroupBy(q => q.Question)
            .Select(g => g.First())
            .ToList();
        if (ordered.Count == 0) ordered = all;

        var seed = StableHash(topicNorm + "|" + difficulty + "|" + count);
        var rng = new Random(seed);
        var shuffled = ordered.OrderBy(_ => rng.Next()).ToList();

        return shuffled.Take(count)
            .Select(q => new AiQuizQuestionDto(q.Question, q.Options, q.CorrectOptionIndex, q.Explanation))
            .ToList();
    }

    private static bool MatchesTopic(Q q, string topicNorm)
    {
        if (string.IsNullOrWhiteSpace(topicNorm)) return true;
        if (topicNorm.Contains("cpu") || topicNorm.Contains("scheduling") || topicNorm.Contains("os") || topicNorm.Contains("operating system"))
            return q.Topics.Contains("cpu") || q.Topics.Contains("scheduling");
        return q.Topics.Any(t => topicNorm.Contains(t, StringComparison.OrdinalIgnoreCase) || t.Contains(topicNorm, StringComparison.OrdinalIgnoreCase));
    }

    private static int StableHash(string value)
    {
        unchecked
        {
            int hash = 23;
            foreach (var ch in value)
                hash = (hash * 31) + ch;
            return Math.Abs(hash);
        }
    }

    internal sealed record Q(string Question, IReadOnlyList<string> Options, int CorrectOptionIndex, string Explanation, string Difficulty, string[] Topics);

    private static List<Q> GetQuestions() => new()
    {
        new("Which scheduling algorithm runs processes in the order they arrive?", new[] { "FCFS", "SJF", "Round Robin", "Priority (Preemptive)" }, 0, "FCFS (First Come, First Served) schedules processes by arrival order.", "easy", new[] { "cpu","scheduling","algorithms","fcfs" }),
        new("In this simulator, which priority value means higher priority?", new[] { "Lower number", "Higher number", "Negative number only", "Priority is ignored" }, 0, "The simulator treats a lower priority number as higher priority.", "easy", new[] { "cpu","scheduling","priority","algorithms" }),
        new("What does Round Robin use to limit CPU time per turn?", new[] { "Time quantum", "Burst estimate", "Priority aging", "Disk quota" }, 0, "Round Robin assigns each ready process a fixed time quantum.", "easy", new[] { "cpu","scheduling","round robin","rr","algorithms" }),
        new("Waiting time is calculated as:", new[] { "Turnaround time - Burst time", "Completion time - Arrival time", "Burst time - Arrival time", "Response time + Burst time" }, 0, "Waiting time is the time spent in the ready queue: WT = TAT - BT.", "easy", new[] { "cpu","scheduling","metrics","waiting" }),
        new("Turnaround time is calculated as:", new[] { "Completion time - Arrival time", "Arrival time - Burst time", "Waiting time - Response time", "Burst time / Total time" }, 0, "Turnaround time measures total time in system: TAT = CT - AT.", "easy", new[] { "cpu","scheduling","metrics","turnaround" }),
        new("Which algorithm is the preemptive version of SJF?", new[] { "SRTF", "FCFS", "Priority (Non-Preemptive)", "Round Robin" }, 0, "SRTF (Shortest Remaining Time First) preempts when a shorter remaining job arrives.", "medium", new[] { "cpu","scheduling","sjf","srtf","algorithms" }),
        new("A common disadvantage of FCFS is:", new[] { "Convoy effect", "Requires time quantum tuning", "Always starves short jobs only", "Cannot handle idle CPU" }, 0, "A long process can block shorter ones in FCFS, causing the convoy effect.", "medium", new[] { "cpu","scheduling","fcfs","algorithms" }),
        new("What happens in Round Robin when a process is not finished within its quantum?", new[] { "It is preempted and moved to the ready queue", "It is terminated", "It gets the CPU until completion", "Its priority is increased automatically" }, 0, "RR preempts unfinished processes and re-queues them for another turn.", "medium", new[] { "cpu","scheduling","round robin","rr" }),
        new("Which metric measures how quickly a process first gets CPU time?", new[] { "Response time", "Throughput", "CPU utilization", "Burst time" }, 0, "Response time = first CPU start - arrival time.", "medium", new[] { "cpu","scheduling","metrics","response" }),
        new("CPU utilization is:", new[] { "(Busy time / Total time) x 100%", "(Total time / Busy time) x 100%", "Processes / Burst time", "Waiting time / Turnaround time" }, 0, "CPU utilization is the percentage of time the CPU was busy.", "easy", new[] { "cpu","scheduling","metrics","utilization" }),
        new("Which issue can occur in priority scheduling?", new[] { "Starvation of low-priority processes", "No context switches possible", "Processes cannot arrive at time 0", "Gantt charts cannot be created" }, 0, "Low-priority processes may wait indefinitely if high-priority processes keep arriving.", "medium", new[] { "cpu","scheduling","priority","starvation" }),
        new("In preemptive priority scheduling, when can a running process be interrupted?", new[] { "When a higher-priority process arrives", "Only when its burst time is even", "Only at the end of the simulation", "Never" }, 0, "Preemptive priority allows a higher-priority arrival to preempt the running process.", "medium", new[] { "cpu","scheduling","priority","preemptive" }),
        new("Which statement about Round Robin time quantum is true?", new[] { "Very small quantum increases context switching overhead", "Very small quantum eliminates waiting time", "Quantum is not used by RR", "Larger quantum always gives best response time" }, 0, "Small quanta improve sharing but cause more context switches/overhead.", "hard", new[] { "cpu","scheduling","round robin","rr","quantum" }),
        new("Context switches in this simulator are counted when:", new[] { "CPU switches from one process to another process", "A process arrives", "The simulation starts", "CPU goes idle" }, 0, "The simulator counts process-to-process transitions (not initial dispatch or idle-to-process).", "hard", new[] { "cpu","scheduling","metrics","context switch" }),
        new("Which algorithm is best described as time-sharing?", new[] { "Round Robin", "FCFS", "SJF", "Priority (Non-Preemptive)" }, 0, "Round Robin gives each process a time slice, supporting time-sharing.", "easy", new[] { "cpu","scheduling","round robin","algorithms" }),
        new("If no process has arrived at the current time, the CPU timeline shows:", new[] { "An idle period", "A random process", "A context switch", "An error" }, 0, "The simulator models idle CPU time when no process is ready.", "easy", new[] { "cpu","scheduling","gantt","idle" }),
        new("Which page lets you run the same workload across multiple algorithms?", new[] { "Compare", "Dashboard", "Documentation", "Learning Center" }, 0, "The Compare page runs selected algorithms on the same input and shows metric winners.", "easy", new[] { "cpu","scheduling","compare","simulator" }),
        new("Which export formats are supported by the simulator reports?", new[] { "PDF and CSV", "PDF and MP4", "CSV and ZIP only", "DOCX only" }, 0, "The project supports PDF and CSV exports from real simulation data.", "easy", new[] { "reports","export","pdf","csv" }),
        new("SRTF can improve average waiting time but may cause:", new[] { "More preemptions/context switches", "No preemption at all", "Longer burst times", "Invalid Gantt charts" }, 0, "Because SRTF is preemptive, it may switch processes more often.", "hard", new[] { "cpu","scheduling","srtf","algorithms" }),
        new("What does the Gantt chart represent?", new[] { "Execution timeline of CPU segments", "Database schema", "Network latency", "Source code structure" }, 0, "A Gantt chart shows which process (or idle) ran during each time segment.", "easy", new[] { "gantt","cpu","scheduling","simulator" }),
    };
}