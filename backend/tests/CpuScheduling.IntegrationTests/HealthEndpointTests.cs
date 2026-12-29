using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace CpuScheduling.IntegrationTests;

public class HealthEndpointTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public HealthEndpointTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GetHealth_ReturnsOkWithApiEnvelope()
    {
        var response = await _client.GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var payload = await response.Content.ReadFromJsonAsync<HealthEnvelope>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        Assert.Equal("ok", payload.Data!.Status);
        Assert.Equal("CpuSchedulingDB", payload.Data.Database.Name);
        Assert.Equal("simulations", payload.Data.Database.Collection);
    }

    private sealed record HealthEnvelope(bool Success, string Message, HealthData? Data);
    private sealed record HealthData(string Status, string Service, DateTime TimestampUtc, string Version, DatabaseData Database);
    private sealed record DatabaseData(string Name, string Collection, bool Configured, bool Connected, string Message);
}
