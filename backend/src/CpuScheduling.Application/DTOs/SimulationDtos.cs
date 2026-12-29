using CpuScheduling.Core.Entities;

namespace CpuScheduling.Application.DTOs;

public record SaveSimulationRequestDto(
    string? Name,
    string? Notes,
    string Algorithm,
    int? TimeQuantum,
    IReadOnlyList<ProcessInputDto> Processes,
    IReadOnlyList<ExecutionSegmentDto> GanttChart,
    IReadOnlyList<ProcessResultDto> ProcessResults,
    ScheduleMetricsDto Metrics
);

public record SimulationSummaryDto(
    string Id,
    string Name,
    string Algorithm,
    string AlgorithmDisplayName,
    int? TimeQuantum,
    int ProcessCount,
    double AverageWaitingTime,
    double AverageTurnaroundTime,
    double AverageResponseTime,
    double CpuUtilization,
    double Throughput,
    int ContextSwitches,
    DateTime CreatedAt
);

public record SimulationDetailDto(
    string Id,
    string Name,
    string Algorithm,
    string AlgorithmDisplayName,
    int? TimeQuantum,
    int ProcessCount,
    double AverageWaitingTime,
    double AverageTurnaroundTime,
    double AverageResponseTime,
    double CpuUtilization,
    double Throughput,
    int ContextSwitches,
    int TotalBusyTime,
    int TotalIdleTime,
    int TotalTime,
    DateTime CreatedAt,
    string? Notes,
    IReadOnlyList<ProcessInputDto> Processes,
    IReadOnlyList<ExecutionSegmentDto> GanttChart,
    IReadOnlyList<ProcessResultDto> ProcessResults
);

public record PagedResultDto<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    long TotalCount,
    int TotalPages
);

public record AlgorithmUsageDto(string Algorithm, string Label, int Count);
public record RecentSimulationDto(string Id, string Name, string Algorithm, double AverageWaitingTime, double AverageTurnaroundTime, double CpuUtilization, DateTime CreatedAt);

public record DashboardStatsDto(
    long TotalSimulations,
    double AverageWaitingTime,
    double AverageTurnaroundTime,
    double AverageCpuUtilization,
    string? MostUsedAlgorithm,
    IReadOnlyList<AlgorithmUsageDto> AlgorithmUsage,
    IReadOnlyList<RecentSimulationDto> RecentSimulations
);

public record CompareRequestDto(
    IReadOnlyList<string> Algorithms,
    int? TimeQuantum,
    IReadOnlyList<ProcessInputDto> Processes
);

public record AlgorithmComparisonResultDto(
    string Algorithm,
    string AlgorithmDisplayName,
    SimulationResultDto Result
);

public record MetricWinnerDto(string Metric, string Algorithm, double Value);
public record CompareResponseDto(
    IReadOnlyList<ProcessInputDto> Processes,
    IReadOnlyList<AlgorithmComparisonResultDto> Results,
    IReadOnlyList<MetricWinnerDto> Winners
);

public static class SimulationMapping
{
    public static SimulationSummaryDto ToSummary(this SimulationRecord r) => new(
        r.Id ?? "",
        r.Name,
        r.Algorithm,
        r.AlgorithmDisplayName,
        r.TimeQuantum,
        r.ProcessCount,
        r.AverageWaitingTime,
        r.AverageTurnaroundTime,
        r.AverageResponseTime,
        r.CpuUtilization,
        r.Throughput,
        r.ContextSwitches,
        r.CreatedAt
    );

    public static SimulationDetailDto ToDetail(this SimulationRecord r) => new(
        r.Id ?? "",
        r.Name,
        r.Algorithm,
        r.AlgorithmDisplayName,
        r.TimeQuantum,
        r.ProcessCount,
        r.AverageWaitingTime,
        r.AverageTurnaroundTime,
        r.AverageResponseTime,
        r.CpuUtilization,
        r.Throughput,
        r.ContextSwitches,
        r.TotalBusyTime,
        r.TotalIdleTime,
        r.TotalTime,
        r.CreatedAt,
        r.Notes,
        r.Processes.Select(p => new ProcessInputDto(p.ProcessId, p.ArrivalTime, p.BurstTime, p.Priority)).ToList(),
        r.GanttChart.Select(s => new ExecutionSegmentDto(s.ProcessId, s.ProcessName, s.StartTime, s.EndTime, s.IsIdle)).ToList(),
        r.ProcessResults.Select(p => new ProcessResultDto(p.ProcessId, p.ProcessName, p.ArrivalTime, p.BurstTime, p.Priority, p.CompletionTime, p.TurnaroundTime, p.WaitingTime, p.ResponseTime)).ToList()
    );
}
