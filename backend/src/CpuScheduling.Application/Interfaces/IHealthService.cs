using CpuScheduling.Application.DTOs;

namespace CpuScheduling.Application.Interfaces;

public interface IHealthService
{
    Task<HealthCheckDto> GetHealthAsync(CancellationToken cancellationToken = default);
}
