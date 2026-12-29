namespace CpuScheduling.Application.DTOs;

public record ProcessInputDto(
    string ProcessId,
    int ArrivalTime,
    int BurstTime,
    int Priority
);

public record RunSimulationRequestDto(
    string Algorithm,
    int? TimeQuantum,
    IReadOnlyList<ProcessInputDto> Processes
);

public record ExecutionSegmentDto(
    string ProcessId,
    string ProcessName,
    int StartTime,
    int EndTime,
    bool IsIdle
);

public record ProcessResultDto(
    string ProcessId,
    string ProcessName,
    int ArrivalTime,
    int BurstTime,
    int Priority,
    int CompletionTime,
    int TurnaroundTime,
    int WaitingTime,
    int ResponseTime
);

public record ScheduleMetricsDto(
    double AverageWaitingTime,
    double AverageTurnaroundTime,
    double AverageResponseTime,
    double CpuUtilization,
    double Throughput,
    int ContextSwitches,
    int TotalBusyTime,
    int TotalIdleTime,
    int TotalTime
);

public record SimulationResultDto(
    string Algorithm,
    string AlgorithmDisplayName,
    int? TimeQuantum,
    IReadOnlyList<ProcessInputDto> Processes,
    IReadOnlyList<ExecutionSegmentDto> GanttChart,
    IReadOnlyList<ProcessResultDto> ProcessResults,
    ScheduleMetricsDto Metrics
);
