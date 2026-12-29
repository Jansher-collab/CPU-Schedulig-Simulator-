using CpuScheduling.Application.Interfaces;
using CpuScheduling.Core.Interfaces;
using CpuScheduling.Infrastructure.Data;
using CpuScheduling.Infrastructure.Repositories;
using CpuScheduling.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace CpuScheduling.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<MongoDbSettings>(options =>
        {
            var section = configuration.GetSection(MongoDbSettings.SectionName);
            options.ConnectionString = section["ConnectionString"] ?? options.ConnectionString;
            options.DatabaseName = section["DatabaseName"] ?? options.DatabaseName;
            options.SimulationsCollectionName = section["SimulationsCollectionName"] ?? options.SimulationsCollectionName;
        });

        services.AddSingleton<IMongoClient>(sp =>
        {
            var settings = sp.GetRequiredService<IOptions<MongoDbSettings>>().Value;
            var connectionString = string.IsNullOrWhiteSpace(settings.ConnectionString)
                ? "mongodb://localhost:27017"
                : settings.ConnectionString;
            return new MongoClient(connectionString);
        });

        services.AddSingleton<MongoDbContext>();
        services.AddScoped<ISimulationRepository, SimulationRepository>();
        services.AddScoped<IHealthService, HealthService>();
        services.AddScoped<IAiAssistantService, AiAssistantService>();

        return services;
    }
}
