namespace CpuScheduling.Application.DTOs;

public record HealthCheckDto(
    string Status,
    string Service,
    DateTime TimestampUtc,
    string Version,
    DatabaseHealthDto Database
);

public record DatabaseHealthDto(
    string Name,
    string Collection,
    bool Configured,
    bool Connected,
    string Message
);
