using CpuScheduling.Core.Entities;

namespace CpuScheduling.Core.Interfaces;

public interface ISimulationRepository
{
    Task<IReadOnlyList<SimulationRecord>> GetRecentAsync(int limit = 10, CancellationToken cancellationToken = default);
    Task<SimulationRecord?> GetByIdAsync(string id, CancellationToken cancellationToken = default);
    Task<SimulationRecord> CreateAsync(SimulationRecord record, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(string id, CancellationToken cancellationToken = default);
    Task<(IReadOnlyList<SimulationRecord> Items, long Total)> SearchAsync(string? search, string? algorithm, DateTime? fromUtc, DateTime? toUtc, string? sort, int page, int pageSize, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<SimulationRecord>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<long> CountAsync(CancellationToken cancellationToken = default);
}
