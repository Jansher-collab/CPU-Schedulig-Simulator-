using System.Net;
using System.Net.Http.Json;

using Microsoft.AspNetCore.Mvc.Testing;

namespace CpuScheduling.IntegrationTests;

public class AiEndpointTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public AiEndpointTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GetStatus_ReturnsReadyOfflineChatbot()
    {
        var response = await _client.GetAsync("/api/ai/status");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<ApiEnvelope<AiStatusData>>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        Assert.True(payload.Data!.Configured);
        Assert.Contains("offline", payload.Data.Model, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("offline", payload.Data.Message, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("ready", payload.Data.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Chat_SupportedProjectQuestion_ReturnsRelevantAnswer()
    {
        var response = await _client.PostAsJsonAsync("/api/ai/chat", new
        {
            message = "How is average waiting time calculated?",
            history = Array.Empty<object>()
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<ApiEnvelope<AiChatData>>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        Assert.Contains("Waiting Time", payload.Data!.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("Turnaround", payload.Data.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("offline", payload.Data.Model, StringComparison.OrdinalIgnoreCase);
    }

    [Theory]
    [InlineData("Explain FCFS scheduling", "FCFS")]
    [InlineData("What is SJF?", "SJF")]
    [InlineData("How does SRTF work?", "SRTF")]
    [InlineData("Explain Priority Non-Preemptive scheduling", "Priority")]
    [InlineData("Explain Priority Preemptive scheduling", "Preemptive")]
    [InlineData("How does Round Robin work with time quantum?", "Round Robin")]
    public async Task Chat_CoversAllSixSchedulingAlgorithms(string question, string expectedKeyword)
    {
        var response = await _client.PostAsJsonAsync("/api/ai/chat", new { message = question, history = Array.Empty<object>() });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<ApiEnvelope<AiChatData>>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        Assert.Contains(expectedKeyword, payload.Data!.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("external API", payload.Data.Reply, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Chat_UnknownQuestion_ReturnsProjectScopeFallback()
    {
        var response = await _client.PostAsJsonAsync("/api/ai/chat", new { message = "blorf zzz qxq", history = Array.Empty<object>() });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<ApiEnvelope<AiChatData>>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        Assert.Contains("CPU Scheduling Simulator project", payload.Data!.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("only help", payload.Data.Reply, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Chat_UnrelatedQuestion_IsRejectedWithProjectScopeFallback()
    {
        var response = await _client.PostAsJsonAsync("/api/ai/chat", new { message = "What's the weather in Paris today?", history = Array.Empty<object>() });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<ApiEnvelope<AiChatData>>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        Assert.Contains("CPU Scheduling Simulator project", payload.Data!.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("weather", payload.Data.Reply, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Explain_UsesActualSuppliedSimulationData()
    {
        var request = new
        {
            result = new
            {
                algorithm = "FCFS",
                algorithmDisplayName = "First Come, First Served (FCFS)",
                timeQuantum = (int?)null,
                processes = new[]
                {
                    new { processId = "P1", arrivalTime = 0, burstTime = 5, priority = 1 },
                    new { processId = "P2", arrivalTime = 2, burstTime = 3, priority = 1 }
                },
                ganttChart = new[]
                {
                    new { processId = "P1", processName = "P1", startTime = 0, endTime = 5, isIdle = false },
                    new { processId = "P2", processName = "P2", startTime = 5, endTime = 8, isIdle = false }
                },
                processResults = new[]
                {
                    new { processId = "P1", processName = "P1", arrivalTime = 0, burstTime = 5, priority = 1, completionTime = 5, turnaroundTime = 5, waitingTime = 0, responseTime = 0 },
                    new { processId = "P2", processName = "P2", arrivalTime = 2, burstTime = 3, priority = 1, completionTime = 8, turnaroundTime = 6, waitingTime = 3, responseTime = 3 }
                },
                metrics = new
                {
                    averageWaitingTime = 1.5,
                    averageTurnaroundTime = 5.5,
                    averageResponseTime = 1.5,
                    cpuUtilization = 100.0,
                    throughput = 0.25,
                    contextSwitches = 1,
                    totalBusyTime = 8,
                    totalIdleTime = 0,
                    totalTime = 8
                }
            }
        };

        var response = await _client.PostAsJsonAsync("/api/ai/explain", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<ApiEnvelope<AiChatData>>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        var reply = payload.Data!.Reply;
        Assert.Contains("First Come, First Served (FCFS)", reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("P1", reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("P2", reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("1.50", reply, StringComparison.OrdinalIgnoreCase); // avg waiting
        Assert.Contains("100.00", reply, StringComparison.OrdinalIgnoreCase); // cpu utilization
        Assert.Contains("Context Switches: 1", reply, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Analyze_UsesActualSuppliedComparisonData()
    {
        var request = new
        {
            comparison = new
            {
                processes = new[]
                {
                    new { processId = "P1", arrivalTime = 0, burstTime = 5, priority = 1 },
                    new { processId = "P2", arrivalTime = 1, burstTime = 3, priority = 1 }
                },
                results = new object[]
                {
                    new
                    {
                        algorithm = "FCFS",
                        algorithmDisplayName = "First Come, First Served (FCFS)",
                        result = new
                        {
                            algorithm = "FCFS",
                            algorithmDisplayName = "First Come, First Served (FCFS)",
                            timeQuantum = (int?)null,
                            processes = new[] { new { processId = "P1", arrivalTime = 0, burstTime = 5, priority = 1 } },
                            ganttChart = new[] { new { processId = "P1", processName = "P1", startTime = 0, endTime = 5, isIdle = false } },
                            processResults = new[] { new { processId = "P1", processName = "P1", arrivalTime = 0, burstTime = 5, priority = 1, completionTime = 5, turnaroundTime = 5, waitingTime = 0, responseTime = 0 } },
                            metrics = new { averageWaitingTime = 2.0, averageTurnaroundTime = 6.0, averageResponseTime = 2.0, cpuUtilization = 100.0, throughput = 0.25, contextSwitches = 1, totalBusyTime = 8, totalIdleTime = 0, totalTime = 8 }
                        }
                    },
                    new
                    {
                        algorithm = "SJF",
                        algorithmDisplayName = "Shortest Job First (SJF)",
                        result = new
                        {
                            algorithm = "SJF",
                            algorithmDisplayName = "Shortest Job First (SJF)",
                            timeQuantum = (int?)null,
                            processes = new[] { new { processId = "P1", arrivalTime = 0, burstTime = 5, priority = 1 } },
                            ganttChart = new[] { new { processId = "P1", processName = "P1", startTime = 0, endTime = 5, isIdle = false } },
                            processResults = new[] { new { processId = "P1", processName = "P1", arrivalTime = 0, burstTime = 5, priority = 1, completionTime = 5, turnaroundTime = 5, waitingTime = 0, responseTime = 0 } },
                            metrics = new { averageWaitingTime = 1.0, averageTurnaroundTime = 5.0, averageResponseTime = 1.0, cpuUtilization = 100.0, throughput = 0.25, contextSwitches = 1, totalBusyTime = 8, totalIdleTime = 0, totalTime = 8 }
                        }
                    }
                },
                winners = new[]
                {
                    new { metric = "Average Waiting Time", algorithm = "SJF", value = 1.0 },
                    new { metric = "Average Turnaround Time", algorithm = "SJF", value = 5.0 }
                }
            }
        };

        var response = await _client.PostAsJsonAsync("/api/ai/analyze", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<ApiEnvelope<AiChatData>>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        var reply = payload.Data!.Reply;
        Assert.Contains("FCFS", reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("SJF", reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("Average Waiting Time", reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("Winner", reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("2.00", reply, StringComparison.OrdinalIgnoreCase); // FCFS avg WT
        Assert.Contains("1.00", reply, StringComparison.OrdinalIgnoreCase); // SJF avg WT
    }

    [Fact]
    public async Task Quiz_GeneratesQuestionsOffline()
    {
        var response = await _client.PostAsJsonAsync("/api/ai/quiz", new { topic = "Round Robin", difficulty = "easy", questionCount = 4 });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payload = await response.Content.ReadFromJsonAsync<ApiEnvelope<AiQuizData>>();
        Assert.NotNull(payload);
        Assert.True(payload!.Success);
        Assert.NotNull(payload.Data);
        Assert.Equal("Round Robin", payload.Data!.Topic);
        Assert.Equal("easy", payload.Data.Difficulty);
        Assert.Equal(4, payload.Data.Questions.Count);
        Assert.All(payload.Data.Questions, q =>
        {
            Assert.False(string.IsNullOrWhiteSpace(q.Question));
            Assert.True(q.Options.Count >= 2);
            Assert.InRange(q.CorrectOptionIndex, 0, q.Options.Count - 1);
            Assert.False(string.IsNullOrWhiteSpace(q.Explanation));
        });
    }

    private sealed record ApiEnvelope<T>(bool Success, string Message, T? Data);
    private sealed record AiStatusData(bool Configured, string Model, string Message);
    private sealed record AiChatData(string Reply, string Model, DateTime GeneratedAtUtc);
    private sealed record AiQuizData(string Topic, string Difficulty, IReadOnlyList<AiQuizQuestionData> Questions);
    private sealed record AiQuizQuestionData(string Question, IReadOnlyList<string> Options, int CorrectOptionIndex, string Explanation);
}
