using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Services;

namespace CpuScheduling.UnitTests;

public class SchedulingServiceTests
{
    private readonly SchedulingService _service = new();

    [Fact]
    public void Fcfs_ComputesExpectedMetrics_AndOrder()
    {
        var request = new RunSimulationRequestDto(
            Algorithm: "FCFS",
            TimeQuantum: null,
            Processes: [
                new ProcessInputDto("P1", 0, 5, 2),
                new ProcessInputDto("P2", 1, 3, 1),
                new ProcessInputDto("P3", 2, 8, 3)
            ]);

        var result = _service.Run(request);

        Assert.Equal("FCFS", result.Algorithm);
        Assert.Equal(3, result.GanttChart.Count);
        Assert.Equal("P1", result.GanttChart[0].ProcessId);
        Assert.Equal(0, result.GanttChart[0].StartTime);
        Assert.Equal(5, result.GanttChart[0].EndTime);
        Assert.Equal("P2", result.GanttChart[1].ProcessId);
        Assert.Equal("P3", result.GanttChart[2].ProcessId);

        var p1 = result.ProcessResults.Single(p => p.ProcessId == "P1");
        var p2 = result.ProcessResults.Single(p => p.ProcessId == "P2");
        var p3 = result.ProcessResults.Single(p => p.ProcessId == "P3");

        Assert.Equal(5, p1.CompletionTime);
        Assert.Equal(5, p1.TurnaroundTime);
        Assert.Equal(0, p1.WaitingTime);
        Assert.Equal(0, p1.ResponseTime);

        Assert.Equal(8, p2.CompletionTime);
        Assert.Equal(7, p2.TurnaroundTime);
        Assert.Equal(4, p2.WaitingTime);
        Assert.Equal(4, p2.ResponseTime);

        Assert.Equal(16, p3.CompletionTime);
        Assert.Equal(14, p3.TurnaroundTime);
        Assert.Equal(6, p3.WaitingTime);
        Assert.Equal(6, p3.ResponseTime);

        Assert.Equal(3.33, result.Metrics.AverageWaitingTime);
        Assert.Equal(8.67, result.Metrics.AverageTurnaroundTime);
        Assert.Equal(3.33, result.Metrics.AverageResponseTime);
        Assert.Equal(100.0, result.Metrics.CpuUtilization);
        Assert.Equal(0.1875, result.Metrics.Throughput);
        Assert.Equal(2, result.Metrics.ContextSwitches); // P1->P2, P2->P3
        Assert.Equal(0, result.Metrics.TotalIdleTime);
    }

    [Fact]
    public void Sjf_NonPreemptive_SelectsShortestBurst_AndBreaksTiesDeterministically()
    {
        // Classic example
        var request = new RunSimulationRequestDto(
            Algorithm: "SJF",
            TimeQuantum: null,
            Processes: [
                new ProcessInputDto("P1", 0, 7, 1),
                new ProcessInputDto("P2", 2, 4, 1),
                new ProcessInputDto("P3", 4, 1, 1),
                new ProcessInputDto("P4", 5, 4, 1)
            ]);

        var result = _service.Run(request);

        Assert.Collection(result.GanttChart,
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(0, s.StartTime); Assert.Equal(7, s.EndTime); },
            s => { Assert.Equal("P3", s.ProcessId); Assert.Equal(7, s.StartTime); Assert.Equal(8, s.EndTime); },
            s => { Assert.Equal("P2", s.ProcessId); Assert.Equal(8, s.StartTime); Assert.Equal(12, s.EndTime); },
            s => { Assert.Equal("P4", s.ProcessId); Assert.Equal(12, s.StartTime); Assert.Equal(16, s.EndTime); }
        );

        var p1 = result.ProcessResults.Single(p => p.ProcessId == "P1");
        var p2 = result.ProcessResults.Single(p => p.ProcessId == "P2");
        var p3 = result.ProcessResults.Single(p => p.ProcessId == "P3");
        var p4 = result.ProcessResults.Single(p => p.ProcessId == "P4");

        Assert.Equal(0, p1.WaitingTime);
        Assert.Equal(6, p2.WaitingTime); // 12-2-4
        Assert.Equal(3, p3.WaitingTime); // 8-4-1
        Assert.Equal(7, p4.WaitingTime); // 16-5-4
        Assert.Equal(4.0, result.Metrics.AverageWaitingTime);
    }

    [Fact]
    public void Srtf_Preempts_WhenShorterRemainingArrives()
    {
        // P1(0,8), P2(1,4), P3(2,2), P4(3,1)
        // Tie-breaking: shortest remaining time, then arrival time, then process ID.
        var request = new RunSimulationRequestDto(
            Algorithm: "SRTF",
            TimeQuantum: null,
            Processes: [
                new ProcessInputDto("P1", 0, 8, 1),
                new ProcessInputDto("P2", 1, 4, 1),
                new ProcessInputDto("P3", 2, 2, 1),
                new ProcessInputDto("P4", 3, 1, 1)
            ]);

        var result = _service.Run(request);

        // t=0 P1(8). t=1 P2(4)<P1(7). t=2 P3(2)<P2(3). t=3 P3(1) ties P4(1) -> earlier arrival (P3) wins.
        // t=4 P4 runs. t=5 P2 resumes. t=8 P1 resumes.
        // Expected: P1 0-1, P2 1-2, P3 2-4, P4 4-5, P2 5-8, P1 8-15
        Assert.Collection(result.GanttChart,
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(0, s.StartTime); Assert.Equal(1, s.EndTime); },
            s => { Assert.Equal("P2", s.ProcessId); Assert.Equal(1, s.StartTime); Assert.Equal(2, s.EndTime); },
            s => { Assert.Equal("P3", s.ProcessId); Assert.Equal(2, s.StartTime); Assert.Equal(4, s.EndTime); },
            s => { Assert.Equal("P4", s.ProcessId); Assert.Equal(4, s.StartTime); Assert.Equal(5, s.EndTime); },
            s => { Assert.Equal("P2", s.ProcessId); Assert.Equal(5, s.StartTime); Assert.Equal(8, s.EndTime); },
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(8, s.StartTime); Assert.Equal(15, s.EndTime); }
        );

        var p1 = result.ProcessResults.Single(p => p.ProcessId == "P1");
        var p2 = result.ProcessResults.Single(p => p.ProcessId == "P2");
        var p3 = result.ProcessResults.Single(p => p.ProcessId == "P3");
        var p4 = result.ProcessResults.Single(p => p.ProcessId == "P4");

        Assert.Equal(15, p1.CompletionTime);
        Assert.Equal(7, p1.WaitingTime); // 15-0-8
        Assert.Equal(0, p1.ResponseTime);

        Assert.Equal(8, p2.CompletionTime);
        Assert.Equal(3, p2.WaitingTime); // 7-4
        Assert.Equal(0, p2.ResponseTime);

        Assert.Equal(4, p3.CompletionTime);
        Assert.Equal(0, p3.WaitingTime); // started at arrival, ran to completion
        Assert.Equal(0, p3.ResponseTime);

        Assert.Equal(5, p4.CompletionTime);
        Assert.Equal(1, p4.WaitingTime); // 2-1
        Assert.Equal(1, p4.ResponseTime);
    }

    [Fact]
    public void Priority_NonPreemptive_LowerNumberMeansHigherPriority()
    {
        var request = new RunSimulationRequestDto(
            Algorithm: "PRIORITY_NP",
            TimeQuantum: null,
            Processes: [
                new ProcessInputDto("P1", 0, 5, 2),
                new ProcessInputDto("P2", 1, 3, 1),
                new ProcessInputDto("P3", 2, 8, 3)
            ]);

        var result = _service.Run(request);

        // P1 arrives at 0 and runs (non-preemptive) 0-5. At 5 available: P2(priority1), P3(priority3) => P2 then P3.
        Assert.Collection(result.GanttChart,
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(0, s.StartTime); Assert.Equal(5, s.EndTime); },
            s => { Assert.Equal("P2", s.ProcessId); Assert.Equal(5, s.StartTime); Assert.Equal(8, s.EndTime); },
            s => { Assert.Equal("P3", s.ProcessId); Assert.Equal(8, s.StartTime); Assert.Equal(16, s.EndTime); }
        );
    }

    [Fact]
    public void Priority_Preemptive_PreemptsOnHigherPriority_AndPreservesRunningOnTie()
    {
        var request = new RunSimulationRequestDto(
            Algorithm: "PRIORITY_P",
            TimeQuantum: null,
            Processes: [
                new ProcessInputDto("P1", 0, 4, 2),
                new ProcessInputDto("P2", 1, 3, 1), // higher priority (lower number)
                new ProcessInputDto("P3", 2, 1, 2)  // same priority as P1, arrives later -> P1 should keep running on tie
            ]);

        var result = _service.Run(request);

        // t=0: P1 starts.
        // t=1: P2 arrives priority 1 < 2 => preempt P1. P2 runs 1-4.
        // t=2: P3 arrives priority 2, but P2 has priority 1.
        // t=4: P2 done. Available P1(rem3,prio2,arr0), P3(rem1,prio2,arr2). Tie on priority => preserve running? no running process now; tie break by arrival then ID => P1 (arr0).
        // P1 runs 4-7, P3 runs 7-8.
        Assert.Collection(result.GanttChart,
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(0, s.StartTime); Assert.Equal(1, s.EndTime); },
            s => { Assert.Equal("P2", s.ProcessId); Assert.Equal(1, s.StartTime); Assert.Equal(4, s.EndTime); },
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(4, s.StartTime); Assert.Equal(7, s.EndTime); },
            s => { Assert.Equal("P3", s.ProcessId); Assert.Equal(7, s.StartTime); Assert.Equal(8, s.EndTime); }
        );

        var p1 = result.ProcessResults.Single(p => p.ProcessId == "P1");
        Assert.Equal(7, p1.CompletionTime);
        Assert.Equal(3, p1.WaitingTime); // 7-0-4
        Assert.Equal(0, p1.ResponseTime);
    }

    [Fact]
    public void RoundRobin_UsesFifoQueue_AndTimeQuantum()
    {
        // Classic RR q=2: P1(0,5), P2(1,4), P3(2,2)
        var request = new RunSimulationRequestDto(
            Algorithm: "RR",
            TimeQuantum: 2,
            Processes: [
                new ProcessInputDto("P1", 0, 5, 1),
                new ProcessInputDto("P2", 1, 4, 1),
                new ProcessInputDto("P3", 2, 2, 1)
            ]);

        var result = _service.Run(request);

        // t=0 P1 runs 0-2. arrivals during slice: P2 at 1, P3 at 2. queue after slice: P2,P3,P1(rem3)
        // t=2 P2 runs 2-4. no new arrivals. queue: P3,P1,P2(rem2)
        // t=4 P3 runs 4-6 completes. queue: P1,P2
        // t=6 P1 runs 6-8. queue: P2,P1(rem1)
        // t=8 P2 runs 8-10 completes. queue: P1
        // t=10 P1 runs 10-11 completes.
        Assert.Collection(result.GanttChart,
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(0, s.StartTime); Assert.Equal(2, s.EndTime); },
            s => { Assert.Equal("P2", s.ProcessId); Assert.Equal(2, s.StartTime); Assert.Equal(4, s.EndTime); },
            s => { Assert.Equal("P3", s.ProcessId); Assert.Equal(4, s.StartTime); Assert.Equal(6, s.EndTime); },
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(6, s.StartTime); Assert.Equal(8, s.EndTime); },
            s => { Assert.Equal("P2", s.ProcessId); Assert.Equal(8, s.StartTime); Assert.Equal(10, s.EndTime); },
            s => { Assert.Equal("P1", s.ProcessId); Assert.Equal(10, s.StartTime); Assert.Equal(11, s.EndTime); }
        );

        var p1 = result.ProcessResults.Single(p => p.ProcessId == "P1");
        var p2 = result.ProcessResults.Single(p => p.ProcessId == "P2");
        var p3 = result.ProcessResults.Single(p => p.ProcessId == "P3");

        Assert.Equal(11, p1.CompletionTime);
        Assert.Equal(11, p1.TurnaroundTime);
        Assert.Equal(6, p1.WaitingTime);
        Assert.Equal(0, p1.ResponseTime);

        Assert.Equal(10, p2.CompletionTime);
        Assert.Equal(9, p2.TurnaroundTime);
        Assert.Equal(5, p2.WaitingTime);
        Assert.Equal(1, p2.ResponseTime);

        Assert.Equal(6, p3.CompletionTime);
        Assert.Equal(4, p3.TurnaroundTime);
        Assert.Equal(2, p3.WaitingTime);
        Assert.Equal(2, p3.ResponseTime);
    }

    [Fact]
    public void Handles_IdleCpu_WhenNoProcessIsReady()
    {
        var request = new RunSimulationRequestDto(
            Algorithm: "FCFS",
            TimeQuantum: null,
            Processes: [
                new ProcessInputDto("P1", 0, 2, 1),
                new ProcessInputDto("P2", 5, 2, 1) // arrives after idle gap
            ]);

        var result = _service.Run(request);

        Assert.Collection(result.GanttChart,
            s => { Assert.Equal("P1", s.ProcessId); Assert.False(s.IsIdle); Assert.Equal(0, s.StartTime); Assert.Equal(2, s.EndTime); },
            s => { Assert.True(s.IsIdle); Assert.Equal(2, s.StartTime); Assert.Equal(5, s.EndTime); },
            s => { Assert.Equal("P2", s.ProcessId); Assert.False(s.IsIdle); Assert.Equal(5, s.StartTime); Assert.Equal(7, s.EndTime); }
        );

        Assert.Equal(3, result.Metrics.TotalIdleTime);
        Assert.Equal(4, result.Metrics.TotalBusyTime);
        Assert.Equal(57.14, result.Metrics.CpuUtilization); // 4/7*100
        Assert.Equal(1, result.Metrics.ContextSwitches); // P1 -> P2 (idle doesn't count as a process switch)
    }

    [Fact]
    public void SingleProcess_ComputesMetricsCorrectly()
    {
        var request = new RunSimulationRequestDto(
            Algorithm: "SJF",
            TimeQuantum: null,
            Processes: [new ProcessInputDto("P1", 3, 4, 1)]
        );

        var result = _service.Run(request);

        Assert.Single(result.GanttChart, s => !s.IsIdle);
        Assert.Contains(result.GanttChart, s => s.IsIdle && s.StartTime == 0 && s.EndTime == 3);

        var p1 = result.ProcessResults.Single();
        Assert.Equal(7, p1.CompletionTime);
        Assert.Equal(4, p1.TurnaroundTime);
        Assert.Equal(0, p1.WaitingTime);
        Assert.Equal(0, p1.ResponseTime);
        Assert.Equal(0, result.Metrics.ContextSwitches);
        Assert.Equal(57.14, result.Metrics.CpuUtilization);
    }

    [Fact]
    public void InvalidRequest_ThrowsForMissingQuantumOnRoundRobin()
    {
        var request = new RunSimulationRequestDto(
            Algorithm: "RR",
            TimeQuantum: null,
            Processes: [new ProcessInputDto("P1", 0, 4, 1)]
        );

        var ex = Assert.Throws<ArgumentException>(() => _service.Run(request));
        Assert.Contains("quantum", ex.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void InvalidRequest_ThrowsForEmptyProcessList()
    {
        var request = new RunSimulationRequestDto("FCFS", null, []);
        Assert.Throws<ArgumentException>(() => _service.Run(request));
    }

    [Fact]
    public void InvalidRequest_ThrowsForDuplicateIds()
    {
        var request = new RunSimulationRequestDto(
            Algorithm: "FCFS",
            TimeQuantum: null,
            Processes: [
                new ProcessInputDto("P1", 0, 2, 1),
                new ProcessInputDto("p1", 1, 2, 1)
            ]);

        Assert.Throws<ArgumentException>(() => _service.Run(request));
    }
}
