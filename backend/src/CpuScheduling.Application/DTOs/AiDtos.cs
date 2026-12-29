using CpuScheduling.Application.DTOs;

namespace CpuScheduling.Application.DTOs;

public record AiStatusDto(bool Configured, string Model, string Message);

public record AiChatMessageDto(string Role, string Content);

public record AiChatRequestDto(string Message, IReadOnlyList<AiChatMessageDto>? History);

public record AiChatResponseDto(string Reply, string Model, DateTime GeneratedAtUtc);

public record AiExplainRequestDto(SimulationResultDto Result);

public record AiAnalysisRequestDto(CompareResponseDto Comparison);

public record AiQuizRequestDto(string Topic, string Difficulty, int QuestionCount);

public record AiQuizQuestionDto(
    string Question,
    IReadOnlyList<string> Options,
    int CorrectOptionIndex,
    string Explanation
);

public record AiQuizResponseDto(string Topic, string Difficulty, IReadOnlyList<AiQuizQuestionDto> Questions);
