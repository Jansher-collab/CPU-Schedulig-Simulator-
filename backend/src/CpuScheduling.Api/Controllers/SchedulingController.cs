using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Interfaces;
using CpuScheduling.Core.Common;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;

namespace CpuScheduling.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SchedulingController : ControllerBase
{
    private readonly ISchedulingService _schedulingService;
    private readonly IValidator<RunSimulationRequestDto> _validator;

    public SchedulingController(ISchedulingService schedulingService, IValidator<RunSimulationRequestDto> validator)
    {
        _schedulingService = schedulingService;
        _validator = validator;
    }

    [HttpPost("validate")]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ApiResponse<object>>> Validate([FromBody] RunSimulationRequestDto request)
    {
        var validation = await _validator.ValidateAsync(request);
        if (!validation.IsValid)
        {
            var errors = validation.Errors.Select(e => e.ErrorMessage).Distinct().ToList();
            return BadRequest(ApiResponse<object>.Fail("Validation failed.", errors));
        }

        return Ok(ApiResponse<object>.Ok(null, "Process input is valid."));
    }

    [HttpPost("run")]
    [ProducesResponseType(typeof(ApiResponse<SimulationResultDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ApiResponse<SimulationResultDto>>> Run([FromBody] RunSimulationRequestDto request, CancellationToken cancellationToken)
    {
        var validation = await _validator.ValidateAsync(request, cancellationToken);
        if (!validation.IsValid)
        {
            var errors = validation.Errors.Select(e => e.ErrorMessage).Distinct().ToList();
            return BadRequest(ApiResponse<object>.Fail("Validation failed.", errors));
        }

        try
        {
            var result = _schedulingService.Run(request);
            return Ok(ApiResponse<SimulationResultDto>.Ok(result, "Simulation completed successfully."));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<object>.Fail("Invalid simulation request.", [ex.Message]));
        }
    }

    [HttpPost("compare")]
    [ProducesResponseType(typeof(ApiResponse<CompareResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
    public ActionResult<ApiResponse<CompareResponseDto>> Compare([FromBody] CompareRequestDto request)
    {
        try
        {
            var result = _schedulingService.Compare(request);
            return Ok(ApiResponse<CompareResponseDto>.Ok(result, "Comparison completed successfully."));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ApiResponse<object>.Fail("Invalid comparison request.", [ex.Message]));
        }
    }

    [HttpGet("algorithms")]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<object>>), StatusCodes.Status200OK)]
    public ActionResult<ApiResponse<IReadOnlyList<object>>> Algorithms()
    {
        var items = new object[]
        {
            new { value = "FCFS", label = "First Come First Serve (FCFS)", supportsTimeQuantum = false },
            new { value = "SJF", label = "Shortest Job First (Non-preemptive)", supportsTimeQuantum = false },
            new { value = "SRTF", label = "Shortest Remaining Time First (Preemptive)", supportsTimeQuantum = false },
            new { value = "PRIORITY_NP", label = "Priority Scheduling (Non-preemptive)", supportsTimeQuantum = false },
            new { value = "PRIORITY_P", label = "Priority Scheduling (Preemptive)", supportsTimeQuantum = false },
            new { value = "RR", label = "Round Robin", supportsTimeQuantum = true },
        };
        return Ok(ApiResponse<IReadOnlyList<object>>.Ok(items));
    }
}
