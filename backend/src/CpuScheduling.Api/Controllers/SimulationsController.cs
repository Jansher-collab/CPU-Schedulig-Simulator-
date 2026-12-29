using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Interfaces;
using CpuScheduling.Core.Common;
using CpuScheduling.Core.Entities;
using CpuScheduling.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace CpuScheduling.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SimulationsController : ControllerBase
{
    private readonly ISimulationRepository _repository;

    public SimulationsController(ISimulationRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<PagedResultDto<SimulationSummaryDto>>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<PagedResultDto<SimulationSummaryDto>>>> List(
        [FromQuery] string? search,
        [FromQuery] string? algorithm,
        [FromQuery] DateTime? fromUtc,
        [FromQuery] DateTime? toUtc,
        [FromQuery] string? sort = "newest",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        var (items, total) = await _repository.SearchAsync(search, algorithm, fromUtc, toUtc, sort, page, pageSize, cancellationToken);
        var totalPages = (int)Math.Max(1, Math.Ceiling(total / (double)Math.Clamp(pageSize, 1, 100)));
        var dto = new PagedResultDto<SimulationSummaryDto>(
            items.Select(x => x.ToSummary()).ToList(),
            Math.Max(1, page),
            Math.Clamp(pageSize, 1, 100),
            total,
            totalPages
        );
        return Ok(ApiResponse<PagedResultDto<SimulationSummaryDto>>.Ok(dto));
    }

    [HttpGet("recent")]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<SimulationSummaryDto>>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<SimulationSummaryDto>>>> Recent([FromQuery] int limit = 10, CancellationToken cancellationToken = default)
    {
        var items = await _repository.GetRecentAsync(Math.Clamp(limit, 1, 50), cancellationToken);
        return Ok(ApiResponse<IReadOnlyList<SimulationSummaryDto>>.Ok(items.Select(x => x.ToSummary()).ToList()));
    }

    [HttpGet("stats")]
    [ProducesResponseType(typeof(ApiResponse<DashboardStatsDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<DashboardStatsDto>>> Stats(CancellationToken cancellationToken = default)
    {
        var all = await _repository.GetAllAsync(cancellationToken);
        var total = all.Count;
        var avgWait = total == 0 ? 0 : Math.Round(all.Average(x => x.AverageWaitingTime), 2);
        var avgTat = total == 0 ? 0 : Math.Round(all.Average(x => x.AverageTurnaroundTime), 2);
        var avgCpu = total == 0 ? 0 : Math.Round(all.Average(x => x.CpuUtilization), 2);

        var usage = all
            .GroupBy(x => x.Algorithm)
            .Select(g => new AlgorithmUsageDto(g.Key, g.First().AlgorithmDisplayName ?? g.Key, g.Count()))
            .OrderByDescending(x => x.Count)
            .ThenBy(x => x.Algorithm)
            .ToList();

        var mostUsed = usage.FirstOrDefault()?.Algorithm;
        var recent = all.Take(5).Select(x => new RecentSimulationDto(
            x.Id ?? "", x.Name, x.Algorithm, x.AverageWaitingTime, x.AverageTurnaroundTime, x.CpuUtilization, x.CreatedAt
        )).ToList();

        var dto = new DashboardStatsDto(total, avgWait, avgTat, avgCpu, mostUsed, usage, recent);
        return Ok(ApiResponse<DashboardStatsDto>.Ok(dto));
    }

    [HttpGet("{id}")]
    [ProducesResponseType(typeof(ApiResponse<SimulationDetailDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<SimulationDetailDto>>> GetById(string id, CancellationToken cancellationToken = default)
    {
        var item = await _repository.GetByIdAsync(id, cancellationToken);
        if (item == null)
            return NotFound(ApiResponse<object>.Fail("Simulation not found."));

        return Ok(ApiResponse<SimulationDetailDto>.Ok(item.ToDetail()));
    }

    [HttpPost]
    [ProducesResponseType(typeof(ApiResponse<SimulationDetailDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ApiResponse<SimulationDetailDto>>> Create([FromBody] SaveSimulationRequestDto request, CancellationToken cancellationToken = default)
    {
        if (request.Processes == null || request.Processes.Count == 0)
            return BadRequest(ApiResponse<object>.Fail("Validation failed.", ["At least one process is required."]));
        if (request.ProcessResults == null || request.ProcessResults.Count == 0)
            return BadRequest(ApiResponse<object>.Fail("Validation failed.", ["Simulation results are required. Save after running a simulation."]));
        if (string.IsNullOrWhiteSpace(request.Algorithm))
            return BadRequest(ApiResponse<object>.Fail("Validation failed.", ["Algorithm is required."]));

        var now = DateTime.UtcNow;
        var name = string.IsNullOrWhiteSpace(request.Name)
            ? $"{request.Algorithm.ToUpperInvariant()} run {now:yyyy-MM-dd HH:mm:ss} UTC"
            : request.Name.Trim();

        var record = new SimulationRecord
        {
            Name = name,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            Algorithm = request.Algorithm.Trim().ToUpperInvariant(),
            AlgorithmDisplayName = request.Algorithm.Trim(),
            TimeQuantum = request.TimeQuantum,
            ProcessCount = request.Processes.Count,
            AverageWaitingTime = request.Metrics.AverageWaitingTime,
            AverageTurnaroundTime = request.Metrics.AverageTurnaroundTime,
            AverageResponseTime = request.Metrics.AverageResponseTime,
            CpuUtilization = request.Metrics.CpuUtilization,
            Throughput = request.Metrics.Throughput,
            ContextSwitches = request.Metrics.ContextSwitches,
            TotalBusyTime = request.Metrics.TotalBusyTime,
            TotalIdleTime = request.Metrics.TotalIdleTime,
            TotalTime = request.Metrics.TotalTime,
            CreatedAt = now,
            Processes = request.Processes.Select(p => new SimulationProcessInput { ProcessId = p.ProcessId, ArrivalTime = p.ArrivalTime, BurstTime = p.BurstTime, Priority = p.Priority }).ToList(),
            GanttChart = request.GanttChart.Select(s => new SimulationSegment { ProcessId = s.ProcessId, ProcessName = s.ProcessName, StartTime = s.StartTime, EndTime = s.EndTime, IsIdle = s.IsIdle }).ToList(),
            ProcessResults = request.ProcessResults.Select(p => new SimulationProcessResult { ProcessId = p.ProcessId, ProcessName = p.ProcessName, ArrivalTime = p.ArrivalTime, BurstTime = p.BurstTime, Priority = p.Priority, CompletionTime = p.CompletionTime, TurnaroundTime = p.TurnaroundTime, WaitingTime = p.WaitingTime, ResponseTime = p.ResponseTime }).ToList()
        };

        var created = await _repository.CreateAsync(record, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, ApiResponse<SimulationDetailDto>.Ok(created.ToDetail(), "Simulation saved."));
    }

    [HttpDelete("{id}")]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<object>>> Delete(string id, CancellationToken cancellationToken = default)
    {
        var deleted = await _repository.DeleteAsync(id, cancellationToken);
        if (!deleted) return NotFound(ApiResponse<object>.Fail("Simulation not found."));
        return Ok(ApiResponse<object>.Ok(null, "Simulation deleted."));
    }
}
