using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Interfaces;
using CpuScheduling.Core.Common;
using Microsoft.AspNetCore.Mvc;

namespace CpuScheduling.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly IHealthService _healthService;

    public HealthController(IHealthService healthService)
    {
        _healthService = healthService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<HealthCheckDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<HealthCheckDto>>> Get(CancellationToken cancellationToken)
    {
        var health = await _healthService.GetHealthAsync(cancellationToken);
        return Ok(ApiResponse<HealthCheckDto>.Ok(health, "API is running."));
    }
}
