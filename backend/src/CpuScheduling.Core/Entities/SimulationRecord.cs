namespace CpuScheduling.Core.Entities;

public class SimulationRecord
{
    public string? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Algorithm { get; set; } = string.Empty;
    public string AlgorithmDisplayName { get; set; } = string.Empty;
    public int? TimeQuantum { get; set; }
    public int ProcessCount { get; set; }
    public double AverageWaitingTime { get; set; }
    public double AverageTurnaroundTime { get; set; }
    public double AverageResponseTime { get; set; }
    public double CpuUtilization { get; set; }
    public double Throughput { get; set; }
    public int ContextSwitches { get; set; }
    public int TotalBusyTime { get; set; }
    public int TotalIdleTime { get; set; }
    public int TotalTime { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? Notes { get; set; }

    public List<SimulationProcessInput> Processes { get; set; } = [];
    public List<SimulationSegment> GanttChart { get; set; } = [];
    public List<SimulationProcessResult> ProcessResults { get; set; } = [];
}

public class SimulationProcessInput
{
    public string ProcessId { get; set; } = string.Empty;
    public int ArrivalTime { get; set; }
    public int BurstTime { get; set; }
    public int Priority { get; set; }
}

public class SimulationSegment
{
    public string ProcessId { get; set; } = string.Empty;
    public string ProcessName { get; set; } = string.Empty;
    public int StartTime { get; set; }
    public int EndTime { get; set; }
    public bool IsIdle { get; set; }
}

public class SimulationProcessResult
{
    public string ProcessId { get; set; } = string.Empty;
    public string ProcessName { get; set; } = string.Empty;
    public int ArrivalTime { get; set; }
    public int BurstTime { get; set; }
    public int Priority { get; set; }
    public int CompletionTime { get; set; }
    public int TurnaroundTime { get; set; }
    public int WaitingTime { get; set; }
    public int ResponseTime { get; set; }
}
