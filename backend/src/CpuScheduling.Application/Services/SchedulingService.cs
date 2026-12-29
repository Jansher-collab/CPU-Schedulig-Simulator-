using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Interfaces;
using CpuScheduling.Core.Enums;

namespace CpuScheduling.Application.Services;

public sealed class SchedulingService : ISchedulingService
{
    public SimulationResultDto Run(RunSimulationRequestDto request)
    {
        var algorithm = ParseAlgorithm(request.Algorithm);
        var quantum = request.TimeQuantum;
        var processes = request.Processes
            .Select(p => new ProcessInput(p.ProcessId.Trim(), p.ArrivalTime, p.BurstTime, p.Priority))
            .OrderBy(p => p.ArrivalTime)
            .ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase)
            .ToList();

        Validate(request, algorithm, processes);

        var segments = algorithm switch
        {
            SchedulingAlgorithm.FCFS => RunFcfs(processes),
            SchedulingAlgorithm.SJF => RunSjf(processes),
            SchedulingAlgorithm.SRTF => RunSrtf(processes),
            SchedulingAlgorithm.PriorityNonPreemptive => RunPriority(processes, preemptive: false),
            SchedulingAlgorithm.PriorityPreemptive => RunPriority(processes, preemptive: true),
            SchedulingAlgorithm.RoundRobin => RunRoundRobin(processes, quantum!.Value),
            _ => throw new ArgumentOutOfRangeException(nameof(request.Algorithm), "Unsupported algorithm.")
        };

        segments = MergeSegments(segments);

        var results = BuildProcessResults(processes, segments);
        var metrics = BuildMetrics(processes, segments, results);

        return new SimulationResultDto(
            Algorithm: algorithm.ToApiValue(),
            AlgorithmDisplayName: algorithm.DisplayName(),
            TimeQuantum: algorithm == SchedulingAlgorithm.RoundRobin ? quantum : null,
            Processes: processes.Select(p => new ProcessInputDto(p.ProcessId, p.ArrivalTime, p.BurstTime, p.Priority)).ToList(),
            GanttChart: segments.Select(s => new ExecutionSegmentDto(s.ProcessId, s.ProcessName, s.Start, s.End, s.IsIdle)).ToList(),
            ProcessResults: results,
            Metrics: metrics
        );
    }

    public CompareResponseDto Compare(CompareRequestDto request)
    {
        if (request.Processes == null || request.Processes.Count == 0)
            throw new ArgumentException("At least one process is required.");
        if (request.Algorithms == null || request.Algorithms.Count == 0)
            throw new ArgumentException("Select at least one algorithm to compare.");

        var distinct = request.Algorithms
            .Where(a => !string.IsNullOrWhiteSpace(a))
            .Select(a => ParseAlgorithm(a).ToApiValue())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (distinct.Count == 0)
            throw new ArgumentException("Select at least one valid algorithm.");

        if (distinct.Contains("RR") && (!request.TimeQuantum.HasValue || request.TimeQuantum.Value <= 0))
            throw new ArgumentException("Round Robin requires a positive time quantum for comparison.");

        var results = new List<AlgorithmComparisonResultDto>();
        foreach (var alg in distinct)
        {
            var run = Run(new RunSimulationRequestDto(alg, request.TimeQuantum, request.Processes));
            results.Add(new AlgorithmComparisonResultDto(run.Algorithm, run.AlgorithmDisplayName, run));
        }

        var winners = new List<MetricWinnerDto>();
        if (results.Count > 0)
        {
            winners.Add(new MetricWinnerDto("Average Waiting Time", results.MinBy(r => r.Result.Metrics.AverageWaitingTime)!.Algorithm, results.Min(r => r.Result.Metrics.AverageWaitingTime)));
            winners.Add(new MetricWinnerDto("Average Turnaround Time", results.MinBy(r => r.Result.Metrics.AverageTurnaroundTime)!.Algorithm, results.Min(r => r.Result.Metrics.AverageTurnaroundTime)));
            winners.Add(new MetricWinnerDto("Average Response Time", results.MinBy(r => r.Result.Metrics.AverageResponseTime)!.Algorithm, results.Min(r => r.Result.Metrics.AverageResponseTime)));
            winners.Add(new MetricWinnerDto("CPU Utilization", results.MaxBy(r => r.Result.Metrics.CpuUtilization)!.Algorithm, results.Max(r => r.Result.Metrics.CpuUtilization)));
            winners.Add(new MetricWinnerDto("Throughput", results.MaxBy(r => r.Result.Metrics.Throughput)!.Algorithm, results.Max(r => r.Result.Metrics.Throughput)));
            winners.Add(new MetricWinnerDto("Context Switches", results.MinBy(r => r.Result.Metrics.ContextSwitches)!.Algorithm, results.Min(r => r.Result.Metrics.ContextSwitches)));
        }

        return new CompareResponseDto(
            Processes: results.First().Result.Processes,
            Results: results,
            Winners: winners
        );
    }

    private static void Validate(RunSimulationRequestDto request, SchedulingAlgorithm algorithm, List<ProcessInput> processes)
    {
        if (processes.Count == 0)
            throw new ArgumentException("At least one process is required.");

        if (processes.Any(p => string.IsNullOrWhiteSpace(p.ProcessId)))
            throw new ArgumentException("Process ID is required.");

        if (processes.Select(p => p.ProcessId.ToUpperInvariant()).Distinct().Count() != processes.Count)
            throw new ArgumentException("Process IDs must be unique.");

        if (processes.Any(p => p.ArrivalTime < 0))
            throw new ArgumentException("Arrival time must be a non-negative integer.");

        if (processes.Any(p => p.BurstTime <= 0))
            throw new ArgumentException("Burst time must be a positive integer.");

        if (algorithm == SchedulingAlgorithm.RoundRobin)
        {
            if (!request.TimeQuantum.HasValue || request.TimeQuantum.Value <= 0)
                throw new ArgumentException("Round Robin requires a positive time quantum.");
        }
    }

    private static SchedulingAlgorithm ParseAlgorithm(string value)
    {
        var v = (value ?? string.Empty).Trim().ToUpperInvariant().Replace("-", "_").Replace(" ", "_");
        return v switch
        {
            "FCFS" => SchedulingAlgorithm.FCFS,
            "SJF" => SchedulingAlgorithm.SJF,
            "SRTF" => SchedulingAlgorithm.SRTF,
            "PRIORITY_NP" or "PRIORITYNONPREEMPTIVE" or "PRIORITY_NON_PREEMPTIVE" => SchedulingAlgorithm.PriorityNonPreemptive,
            "PRIORITY_P" or "PRIORITYPREEMPTIVE" or "PRIORITY_PREEMPTIVE" => SchedulingAlgorithm.PriorityPreemptive,
            "RR" or "ROUNDROBIN" or "ROUND_ROBIN" => SchedulingAlgorithm.RoundRobin,
            _ => throw new ArgumentException("Unsupported algorithm. Use FCFS, SJF, SRTF, PRIORITY_NP, PRIORITY_P, or RR.")
        };
    }

    private static List<Segment> RunFcfs(List<ProcessInput> processes)
    {
        var ordered = processes.OrderBy(p => p.ArrivalTime).ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase).ToList();
        var segments = new List<Segment>();
        var time = 0;

        foreach (var p in ordered)
        {
            if (time < p.ArrivalTime)
            {
                segments.Add(Segment.Idle(time, p.ArrivalTime));
                time = p.ArrivalTime;
            }
            segments.Add(Segment.Run(p.ProcessId, time, time + p.BurstTime));
            time += p.BurstTime;
        }

        return segments;
    }

    private static List<Segment> RunSjf(List<ProcessInput> processes)
    {
        var remaining = processes.ToList();
        var segments = new List<Segment>();
        var time = 0;
        var completed = 0;

        while (completed < processes.Count)
        {
            var available = remaining.Where(p => p.ArrivalTime <= time).ToList();
            if (available.Count == 0)
            {
                var nextArrival = remaining.Min(p => p.ArrivalTime);
                if (time < nextArrival)
                {
                    segments.Add(Segment.Idle(time, nextArrival));
                    time = nextArrival;
                }
                continue;
            }

            var next = available
                .OrderBy(p => p.BurstTime)
                .ThenBy(p => p.ArrivalTime)
                .ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase)
                .First();

            segments.Add(Segment.Run(next.ProcessId, time, time + next.BurstTime));
            time += next.BurstTime;
            remaining.Remove(next);
            completed++;
        }

        return segments;
    }

    private static List<Segment> RunSrtf(List<ProcessInput> processes)
    {
        var state = processes.ToDictionary(p => p.ProcessId, p => new RuntimeProcess(p));
        var segments = new List<Segment>();
        var time = processes.Min(p => p.ArrivalTime);
        var completed = 0;
        string? current = null;

        // If earliest arrival is after 0, add idle from 0.
        if (time > 0)
        {
            segments.Add(Segment.Idle(0, time));
        }

        while (completed < processes.Count)
        {
            var available = state.Values
                .Where(p => p.ArrivalTime <= time && p.Remaining > 0)
                .ToList();

            if (available.Count == 0)
            {
                var nextArrival = state.Values.Where(p => p.Remaining > 0).Min(p => p.ArrivalTime);
                if (time < nextArrival)
                {
                    segments.Add(Segment.Idle(time, nextArrival));
                    current = null;
                    time = nextArrival;
                }
                continue;
            }

            var next = available
                .OrderBy(p => p.Remaining)
                .ThenBy(p => p.ArrivalTime)
                .ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase)
                .First();

            if (current != next.ProcessId)
            {
                segments.Add(Segment.Run(next.ProcessId, time, time + 1));
                current = next.ProcessId;
            }
            else
            {
                // extend last segment (will be merged anyway)
                segments.Add(Segment.Run(next.ProcessId, time, time + 1));
            }

            next.Remaining--;
            time++;

            if (next.Remaining == 0)
            {
                completed++;
                // current may change next loop
            }
        }

        return segments;
    }

    private static List<Segment> RunPriority(List<ProcessInput> processes, bool preemptive)
    {
        if (!preemptive)
        {
            var remaining = processes.ToList();
            var segments = new List<Segment>();
            var time = 0;
            var completed = 0;

            while (completed < processes.Count)
            {
                var available = remaining.Where(p => p.ArrivalTime <= time).ToList();
                if (available.Count == 0)
                {
                    var nextArrival = remaining.Min(p => p.ArrivalTime);
                    if (time < nextArrival)
                    {
                        segments.Add(Segment.Idle(time, nextArrival));
                        time = nextArrival;
                    }
                    continue;
                }

                var next = available
                    .OrderBy(p => p.Priority) // lower numeric value = higher priority
                    .ThenBy(p => p.ArrivalTime)
                    .ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase)
                    .First();

                segments.Add(Segment.Run(next.ProcessId, time, time + next.BurstTime));
                time += next.BurstTime;
                remaining.Remove(next);
                completed++;
            }

            return segments;
        }

        // Preemptive priority
        var state = processes.ToDictionary(p => p.ProcessId, p => new RuntimeProcess(p));
        var segs = new List<Segment>();
        var t = processes.Min(p => p.ArrivalTime);
        var done = 0;
        string? current = null;

        if (t > 0) segs.Add(Segment.Idle(0, t));

        while (done < processes.Count)
        {
            var available = state.Values.Where(p => p.ArrivalTime <= t && p.Remaining > 0).ToList();
            if (available.Count == 0)
            {
                var nextArrival = state.Values.Where(p => p.Remaining > 0).Min(p => p.ArrivalTime);
                if (t < nextArrival)
                {
                    segs.Add(Segment.Idle(t, nextArrival));
                    current = null;
                    t = nextArrival;
                }
                continue;
            }

            // Deterministic tie-breaking for preemptive priority:
            // lower numeric value = higher priority.
            // On ties, preserve the running process if it is among the tied best; otherwise arrival time then process ID.
            RuntimeProcess nextProc;
            var bestPriority = available.Min(p => p.Priority);
            var best = available.Where(p => p.Priority == bestPriority).ToList();
            if (current != null)
            {
                var running = best.FirstOrDefault(p => p.ProcessId == current);
                if (running != null)
                {
                    nextProc = running;
                }
                else
                {
                    nextProc = best
                        .OrderBy(p => p.ArrivalTime)
                        .ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase)
                        .First();
                }
            }
            else
            {
                nextProc = best
                    .OrderBy(p => p.ArrivalTime)
                    .ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase)
                    .First();
            }

            segs.Add(Segment.Run(nextProc.ProcessId, t, t + 1));
            current = nextProc.ProcessId;
            nextProc.Remaining--;
            t++;
            if (nextProc.Remaining == 0)
            {
                done++;
                // keep current as-is; next iteration will reselect
            }
        }

        return segs;
    }

    private static List<Segment> RunRoundRobin(List<ProcessInput> processes, int quantum)
    {
        // Deterministic RR rules:
        // - FIFO ready queue.
        // - Processes are enqueued when they arrive (arrival time <= current time).
        // - At a quantum boundary / completion, enqueue newly arrived processes first (by arrival time, then process ID),
        //   then enqueue the preempted process (if any). This preserves arrival-time respect and FIFO fairness.
        // - Initial order for processes arriving at same time: arrival time then process ID.
        var state = processes
            .OrderBy(p => p.ArrivalTime)
            .ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase)
            .Select(p => new RuntimeProcess(p))
            .ToList();
        var byId = state.ToDictionary(p => p.ProcessId);
        var segments = new List<Segment>();
        var ready = new Queue<string>();
        var arrived = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        var time = 0;
        var completed = 0;
        var n = state.Count;

        void EnqueueArrivals(int upToTimeInclusive)
        {
            foreach (var p in state.OrderBy(p => p.ArrivalTime).ThenBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase))
            {
                if (p.ArrivalTime <= upToTimeInclusive && p.Remaining > 0 && !arrived.Contains(p.ProcessId) && !ready.Contains(p.ProcessId))
                {
                    ready.Enqueue(p.ProcessId);
                    arrived.Add(p.ProcessId);
                }
            }
        }

        // jump to first arrival
        var firstArrival = state.Min(p => p.ArrivalTime);
        if (firstArrival > 0)
        {
            segments.Add(Segment.Idle(0, firstArrival));
            time = firstArrival;
        }
        else
        {
            time = 0;
        }

        EnqueueArrivals(time);

        while (completed < n)
        {
            if (ready.Count == 0)
            {
                var nextArrival = state.Where(p => p.Remaining > 0 && !arrived.Contains(p.ProcessId)).Min(p => p.ArrivalTime);
                if (time < nextArrival)
                {
                    segments.Add(Segment.Idle(time, nextArrival));
                    time = nextArrival;
                }
                EnqueueArrivals(time);
                continue;
            }

            var currentId = ready.Dequeue();
            var current = byId[currentId];
            // If it was already completed (shouldn't happen), skip.
            if (current.Remaining <= 0) continue;

            var slice = Math.Min(quantum, current.Remaining);
            var start = time;
            var end = time + slice;
            segments.Add(Segment.Run(current.ProcessId, start, end));

            // Advance time in 1-unit steps logically but we already emitted a segment.
            // We must enqueue arrivals that happen during (start, end] before re-enqueueing current if it remains.
            for (var t = start + 1; t <= end; t++)
            {
                EnqueueArrivals(t);
            }

            current.Remaining -= slice;
            time = end;

            if (current.Remaining == 0)
            {
                completed++;
            }
            else
            {
                // Re-enqueue current after arrivals that happened during its slice.
                ready.Enqueue(current.ProcessId);
            }
        }

        return segments;
    }

    private static List<Segment> MergeSegments(List<Segment> segments)
    {
        var merged = new List<Segment>();
        foreach (var seg in segments.OrderBy(s => s.Start).ThenBy(s => s.End))
        {
            if (seg.End <= seg.Start) continue;
            if (merged.Count == 0)
            {
                merged.Add(seg);
                continue;
            }

            var last = merged[^1];
            if (last.IsIdle == seg.IsIdle && string.Equals(last.ProcessId, seg.ProcessId, StringComparison.OrdinalIgnoreCase) && last.End == seg.Start)
            {
                merged[^1] = last with { End = seg.End };
            }
            else
            {
                // If same process continues but there was a tiny gap (shouldn't happen) or different, just add.
                merged.Add(seg);
            }
        }
        return merged;
    }

    private static List<ProcessResultDto> BuildProcessResults(List<ProcessInput> processes, List<Segment> segments)
    {
        var results = new List<ProcessResultDto>();
        foreach (var p in processes.OrderBy(p => p.ProcessId, StringComparer.OrdinalIgnoreCase))
        {
            var procSegments = segments.Where(s => !s.IsIdle && string.Equals(s.ProcessId, p.ProcessId, StringComparison.OrdinalIgnoreCase)).ToList();
            if (procSegments.Count == 0)
                throw new InvalidOperationException($"Process '{p.ProcessId}' was never scheduled.");

            var firstStart = procSegments.Min(s => s.Start);
            var completion = procSegments.Max(s => s.End);
            var turnaround = completion - p.ArrivalTime;
            var waiting = turnaround - p.BurstTime;
            var response = firstStart - p.ArrivalTime;
            results.Add(new ProcessResultDto(
                p.ProcessId,
                p.ProcessId,
                p.ArrivalTime,
                p.BurstTime,
                p.Priority,
                completion,
                turnaround,
                waiting,
                response
            ));
        }
        return results;
    }

    private static ScheduleMetricsDto BuildMetrics(List<ProcessInput> processes, List<Segment> segments, List<ProcessResultDto> results)
    {
        var totalBusy = segments.Where(s => !s.IsIdle).Sum(s => s.End - s.Start);
        var totalIdle = segments.Where(s => s.IsIdle).Sum(s => s.End - s.Start);
        var start = segments.Count > 0 ? segments.Min(s => s.Start) : 0;
        var end = segments.Count > 0 ? segments.Max(s => s.End) : 0;
        var totalTime = Math.Max(0, end - start);

        // Context switches: transitions between different executing processes.
        // Do not count initial dispatch or idle-to-process transitions.
        int contextSwitches = 0;
        string? lastProcess = null;
        foreach (var seg in segments.OrderBy(s => s.Start))
        {
            if (seg.IsIdle) continue;
            if (lastProcess == null)
            {
                lastProcess = seg.ProcessId; // initial dispatch, not counted
                continue;
            }
            if (!string.Equals(lastProcess, seg.ProcessId, StringComparison.OrdinalIgnoreCase))
            {
                contextSwitches++;
                lastProcess = seg.ProcessId;
            }
            // same process continues: no switch
        }

        var count = results.Count;
        var avgWait = count == 0 ? 0 : results.Average(r => r.WaitingTime);
        var avgTat = count == 0 ? 0 : results.Average(r => r.TurnaroundTime);
        var avgResp = count == 0 ? 0 : results.Average(r => r.ResponseTime);
        var cpuUtil = totalTime == 0 ? 0 : (double)totalBusy / totalTime * 100.0;
        var throughput = totalTime == 0 ? 0 : (double)count / totalTime;

        return new ScheduleMetricsDto(
            AverageWaitingTime: Math.Round(avgWait, 2),
            AverageTurnaroundTime: Math.Round(avgTat, 2),
            AverageResponseTime: Math.Round(avgResp, 2),
            CpuUtilization: Math.Round(cpuUtil, 2),
            Throughput: Math.Round(throughput, 4),
            ContextSwitches: contextSwitches,
            TotalBusyTime: totalBusy,
            TotalIdleTime: totalIdle,
            TotalTime: totalTime
        );
    }

    private sealed record ProcessInput(string ProcessId, int ArrivalTime, int BurstTime, int Priority);

    private sealed class RuntimeProcess
    {
        public RuntimeProcess(ProcessInput input)
        {
            ProcessId = input.ProcessId;
            ArrivalTime = input.ArrivalTime;
            BurstTime = input.BurstTime;
            Priority = input.Priority;
            Remaining = input.BurstTime;
        }

        public string ProcessId { get; }
        public int ArrivalTime { get; }
        public int BurstTime { get; }
        public int Priority { get; }
        public int Remaining { get; set; }
    }

    private sealed record Segment(string ProcessId, string ProcessName, int Start, int End, bool IsIdle)
    {
        public static Segment Idle(int start, int end) => new("IDLE", "Idle", start, end, true);
        public static Segment Run(string processId, int start, int end) => new(processId, processId, start, end, false);
    }
}

internal static class SchedulingAlgorithmExtensions
{
    public static string ToApiValue(this SchedulingAlgorithm algorithm) => algorithm switch
    {
        SchedulingAlgorithm.FCFS => "FCFS",
        SchedulingAlgorithm.SJF => "SJF",
        SchedulingAlgorithm.SRTF => "SRTF",
        SchedulingAlgorithm.PriorityNonPreemptive => "PRIORITY_NP",
        SchedulingAlgorithm.PriorityPreemptive => "PRIORITY_P",
        SchedulingAlgorithm.RoundRobin => "RR",
        _ => algorithm.ToString()
    };

    public static string DisplayName(this SchedulingAlgorithm algorithm) => algorithm switch
    {
        SchedulingAlgorithm.FCFS => "First Come First Serve (FCFS)",
        SchedulingAlgorithm.SJF => "Shortest Job First (SJF)",
        SchedulingAlgorithm.SRTF => "Shortest Remaining Time First (SRTF)",
        SchedulingAlgorithm.PriorityNonPreemptive => "Priority Scheduling (Non-preemptive)",
        SchedulingAlgorithm.PriorityPreemptive => "Priority Scheduling (Preemptive)",
        SchedulingAlgorithm.RoundRobin => "Round Robin (RR)",
        _ => algorithm.ToString()
    };
}
