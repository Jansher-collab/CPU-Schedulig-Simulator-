using CpuScheduling.Application.DTOs;
using CpuScheduling.Infrastructure.Services;

namespace CpuScheduling.UnitTests;

public class AiAssistantServiceTests
{
    private readonly AiAssistantService _service = new();

    [Fact]
    public void GetStatus_ReturnsOfflineReady()
    {
        var status = _service.GetStatus();

        Assert.True(status.Configured);
        Assert.Contains("offline", status.Model, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("offline", status.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task ChatAsync_SupportedQuestion_ReturnsRelevantProjectAnswer()
    {
        var result = await _service.ChatAsync(new AiChatRequestDto("How do I compare algorithms in this simulator?", Array.Empty<AiChatMessageDto>()));

        Assert.Contains("Compare", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("algorithm", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Equal("offline-project-help-chatbot", result.Model);
    }

    [Fact]
    public async Task ChatAsync_UnknownQuestion_ReturnsProjectScopeFallback()
    {
        var result = await _service.ChatAsync(new AiChatRequestDto("blorf zzz qxq", Array.Empty<AiChatMessageDto>()));

        Assert.Contains("CPU Scheduling Simulator project", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("only help", result.Reply, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task ChatAsync_UnrelatedQuestion_ReturnsProjectScopeFallback()
    {
        var result = await _service.ChatAsync(new AiChatRequestDto("Tell me a joke about cats", Array.Empty<AiChatMessageDto>()));

        Assert.Contains("CPU Scheduling Simulator project", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("cat", result.Reply, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task ChatAsync_EmptyMessage_ThrowsArgumentException()
    {
        await Assert.ThrowsAsync<ArgumentException>(() => _service.ChatAsync(new AiChatRequestDto("   ", Array.Empty<AiChatMessageDto>())));
    }

    [Fact]
    public async Task ExplainSimulationAsync_UsesActualSuppliedData()
    {
        var resultDto = new SimulationResultDto(
            "RR",
            "Round Robin (RR)",
            2,
            new List<ProcessInputDto> { new("P1", 0, 4, 1) },
            new List<ExecutionSegmentDto> { new("P1", "P1", 0, 4, false) },
            new List<ProcessResultDto> { new("P1", "P1", 0, 4, 1, 4, 4, 0, 0) },
            new ScheduleMetricsDto(0, 4, 0, 100, 0.25, 0, 4, 0, 4)
        );

        var result = await _service.ExplainSimulationAsync(new AiExplainRequestDto(resultDto));

        Assert.Contains("Round Robin (RR)", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("Time Quantum: 2", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("P1", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("Average Waiting Time: 0.00", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("CPU Utilization: 100.00%", result.Reply, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task AnalyzeComparisonAsync_UsesActualSuppliedData()
    {
        var comparison = new CompareResponseDto(
            new List<ProcessInputDto> { new("P1", 0, 4, 1) },
            new List<AlgorithmComparisonResultDto>
            {
                new("FCFS", "First Come, First Served (FCFS)", MakeResult("FCFS", "First Come, First Served (FCFS)", 2.0, 6.0, 2.0, 1)),
                new("SJF", "Shortest Job First (SJF)", MakeResult("SJF", "Shortest Job First (SJF)", 1.0, 5.0, 1.0, 1))
            },
            new List<MetricWinnerDto> { new("Average Waiting Time", "SJF", 1.0) }
        );

        var result = await _service.AnalyzeComparisonAsync(new AiAnalysisRequestDto(comparison));

        Assert.Contains("First Come, First Served (FCFS)", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("Shortest Job First (SJF)", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("Average Waiting Time", result.Reply, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("1.00", result.Reply, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task GenerateQuizAsync_ReturnsLocalQuestions()
    {
        var quiz = await _service.GenerateQuizAsync(new AiQuizRequestDto("CPU scheduling", "easy", 4));

        Assert.Equal("CPU scheduling", quiz.Topic);
        Assert.Equal("easy", quiz.Difficulty);
        Assert.Equal(4, quiz.Questions.Count);
        Assert.All(quiz.Questions, q =>
        {
            Assert.False(string.IsNullOrWhiteSpace(q.Question));
            Assert.NotEmpty(q.Options);
            Assert.InRange(q.CorrectOptionIndex, 0, q.Options.Count - 1);
            Assert.False(string.IsNullOrWhiteSpace(q.Explanation));
        });
    }

    private static SimulationResultDto MakeResult(string algo, string display, double avgWt, double avgTat, double avgRt, int cs)
    {
        return new SimulationResultDto(
            algo,
            display,
            null,
            new List<ProcessInputDto> { new("P1", 0, 4, 1) },
            new List<ExecutionSegmentDto> { new("P1", "P1", 0, 4, false) },
            new List<ProcessResultDto> { new("P1", "P1", 0, 4, 1, 4, 4, 0, 0) },
            new ScheduleMetricsDto(avgWt, avgTat, avgRt, 100, 0.25, cs, 4, 0, 4)
        );
    }
}
