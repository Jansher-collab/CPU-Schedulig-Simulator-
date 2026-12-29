using CpuScheduling.Core.Entities;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Bson.Serialization;
using MongoDB.Bson.Serialization.IdGenerators;
using MongoDB.Bson.Serialization.Serializers;
using MongoDB.Driver;

namespace CpuScheduling.Infrastructure.Data;

public class MongoDbContext
{
    private static bool _mapped;
    private static readonly object _mapLock = new();

    private readonly IMongoDatabase _database;
    private readonly MongoDbSettings _settings;

    public MongoDbContext(IOptions<MongoDbSettings> options, IMongoClient client)
    {
        _settings = options.Value;
        EnsureMappings();
        _database = client.GetDatabase(_settings.DatabaseName);
    }

    public IMongoCollection<T> GetCollection<T>(string collectionName)
        => _database.GetCollection<T>(collectionName);

    public IMongoDatabase Database => _database;

    public string DatabaseName => _settings.DatabaseName;
    public string SimulationsCollectionName => _settings.SimulationsCollectionName;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_settings.ConnectionString) &&
        !string.IsNullOrWhiteSpace(_settings.DatabaseName);

    public async Task<bool> CanConnectAsync(CancellationToken cancellationToken = default)
    {
        if (!IsConfigured) return false;

        try
        {
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            cts.CancelAfter(TimeSpan.FromSeconds(2));
            await _database.RunCommandAsync<BsonDocument>(
                new BsonDocument("ping", 1),
                cancellationToken: cts.Token);
            return true;
        }
        catch
        {
            return false;
        }
    }

    private static void EnsureMappings()
    {
        if (_mapped) return;
        lock (_mapLock)
        {
            if (_mapped) return;

            if (!BsonClassMap.IsClassMapRegistered(typeof(SimulationRecord)))
            {
                BsonClassMap.RegisterClassMap<SimulationRecord>(cm =>
                {
                    cm.AutoMap();
                    cm.MapIdProperty(x => x.Id)
                        .SetIdGenerator(StringObjectIdGenerator.Instance)
                        .SetSerializer(new StringSerializer(BsonType.ObjectId));
                    cm.SetIgnoreExtraElements(true);
                });
            }

            _mapped = true;
        }
    }
}
