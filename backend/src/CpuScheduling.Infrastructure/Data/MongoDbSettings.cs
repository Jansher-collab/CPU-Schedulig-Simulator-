namespace CpuScheduling.Infrastructure.Data;

public class MongoDbSettings
{
    public const string SectionName = "MongoDb";

    public string ConnectionString { get; set; } = string.Empty;
    public string DatabaseName { get; set; } = "CpuSchedulingDB";
    public string SimulationsCollectionName { get; set; } = "simulations";
}
