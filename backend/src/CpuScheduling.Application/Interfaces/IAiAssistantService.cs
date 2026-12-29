using CpuScheduling.Application.DTOs;

namespace CpuScheduling.Application.Interfaces;

public interface IAiAssistantService
{
    AiStatusDto GetStatus();
    Task<AiChatResponseDto> ChatAsync(AiChatRequestDto request, CancellationToken cancellationToken = default);
    Task<AiChatResponseDto> ExplainSimulationAsync(AiExplainRequestDto request, CancellationToken cancellationToken = default);
    Task<AiChatResponseDto> AnalyzeComparisonAsync(AiAnalysisRequestDto request, CancellationToken cancellationToken = default);
    Task<AiQuizResponseDto> GenerateQuizAsync(AiQuizRequestDto request, CancellationToken cancellationToken = default);
}
