using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Interfaces;
using CpuScheduling.Infrastructure.Data;

namespace CpuScheduling.Infrastructure.Services;

public class HealthService : IHealthService
{
    private readonly MongoDbContext _dbContext;

    public HealthService(MongoDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<HealthCheckDto> GetHealthAsync(CancellationToken cancellationToken = default)
    {
        var configured = _dbContext.IsConfigured;
        var connected = await _dbContext.CanConnectAsync(cancellationToken);

        var message = !configured
            ? "MongoDB connection is not configured."
            : connected
                ? "MongoDB connection is healthy."
                : "MongoDB is configured but the connection could not be established.";

        return new HealthCheckDto(
            Status: "ok",
            Service: "CPU Scheduling Simulator API",
            TimestampUtc: DateTime.UtcNow,
            Version: typeof(HealthService).Assembly.GetName().Version?.ToString() ?? "1.0.0",
            Database: new DatabaseHealthDto(
                Name: _dbContext.DatabaseName,
                Collection: _dbContext.SimulationsCollectionName,
                Configured: configured,
                Connected: connected,
                Message: message
            )
        );
    }
}
