using CpuScheduling.Core.Entities;
using CpuScheduling.Core.Interfaces;
using CpuScheduling.Infrastructure.Data;
using MongoDB.Bson;
using MongoDB.Driver;

namespace CpuScheduling.Infrastructure.Repositories;

public class SimulationRepository : ISimulationRepository
{
    private readonly IMongoCollection<SimulationRecord> _collection;

    public SimulationRepository(MongoDbContext context)
    {
        _collection = context.GetCollection<SimulationRecord>(context.SimulationsCollectionName);
    }

    public async Task<IReadOnlyList<SimulationRecord>> GetRecentAsync(int limit = 10, CancellationToken cancellationToken = default)
    {
        return await _collection.Find(FilterDefinition<SimulationRecord>.Empty)
            .SortByDescending(x => x.CreatedAt)
            .Limit(limit)
            .ToListAsync(cancellationToken);
    }

    public async Task<SimulationRecord?> GetByIdAsync(string id, CancellationToken cancellationToken = default)
    {
        if (!ObjectId.TryParse(id, out _)) return null;
        return await _collection.Find(x => x.Id == id).FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<SimulationRecord> CreateAsync(SimulationRecord record, CancellationToken cancellationToken = default)
    {
        record.CreatedAt = DateTime.UtcNow;
        await _collection.InsertOneAsync(record, cancellationToken: cancellationToken);
        return record;
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken cancellationToken = default)
    {
        if (!ObjectId.TryParse(id, out _)) return false;
        var result = await _collection.DeleteOneAsync(x => x.Id == id, cancellationToken);
        return result.DeletedCount > 0;
    }

    public async Task<(IReadOnlyList<SimulationRecord> Items, long Total)> SearchAsync(
        string? search, string? algorithm, DateTime? fromUtc, DateTime? toUtc, string? sort, int page, int pageSize, CancellationToken cancellationToken = default)
    {
        var filter = BuildFilter(search, algorithm, fromUtc, toUtc);

        var sortDef = sort?.ToLowerInvariant() switch
        {
            "oldest" => Builders<SimulationRecord>.Sort.Ascending(x => x.CreatedAt),
            "name" => Builders<SimulationRecord>.Sort.Ascending(x => x.Name).Descending(x => x.CreatedAt),
            "avgwait" => Builders<SimulationRecord>.Sort.Ascending(x => x.AverageWaitingTime).Descending(x => x.CreatedAt),
            "avgturnaround" => Builders<SimulationRecord>.Sort.Ascending(x => x.AverageTurnaroundTime).Descending(x => x.CreatedAt),
            _ => Builders<SimulationRecord>.Sort.Descending(x => x.CreatedAt)
        };

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var skip = (page - 1) * pageSize;

        var total = await _collection.CountDocumentsAsync(filter, cancellationToken: cancellationToken);
        var items = await _collection.Find(filter)
            .Sort(sortDef)
            .Skip(skip)
            .Limit(pageSize)
            .ToListAsync(cancellationToken);

        return (items, total);
    }

    public async Task<IReadOnlyList<SimulationRecord>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _collection.Find(FilterDefinition<SimulationRecord>.Empty)
            .SortByDescending(x => x.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<long> CountAsync(CancellationToken cancellationToken = default)
    {
        return await _collection.CountDocumentsAsync(FilterDefinition<SimulationRecord>.Empty, cancellationToken: cancellationToken);
    }

    private static FilterDefinition<SimulationRecord> BuildFilter(string? search, string? algorithm, DateTime? fromUtc, DateTime? toUtc)
    {
        var builder = Builders<SimulationRecord>.Filter;
        var filters = new List<FilterDefinition<SimulationRecord>>();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var escaped = System.Text.RegularExpressions.Regex.Escape(search.Trim());
            var regex = new BsonRegularExpression(escaped, "i");
            filters.Add(builder.Or(
                builder.Regex(x => x.Name, regex),
                builder.Regex(x => x.Algorithm, regex),
                builder.Regex(x => x.AlgorithmDisplayName, regex),
                builder.Regex(x => x.Notes, regex)
            ));
        }

        if (!string.IsNullOrWhiteSpace(algorithm) && !string.Equals(algorithm, "ALL", StringComparison.OrdinalIgnoreCase))
        {
            filters.Add(builder.Eq(x => x.Algorithm, algorithm.Trim().ToUpperInvariant()));
        }

        if (fromUtc.HasValue)
        {
            filters.Add(builder.Gte(x => x.CreatedAt, fromUtc.Value));
        }

        if (toUtc.HasValue)
        {
            // inclusive end of day
            filters.Add(builder.Lte(x => x.CreatedAt, toUtc.Value));
        }

        return filters.Count == 0 ? builder.Empty : builder.And(filters);
    }
}
