using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Interfaces;
using CpuScheduling.Core.Common;
using Microsoft.AspNetCore.Mvc;

namespace CpuScheduling.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AiController : ControllerBase
{
    private readonly IAiAssistantService _ai;

    public AiController(IAiAssistantService ai)
    {
        _ai = ai;
    }

    [HttpGet("status")]
    [ProducesResponseType(typeof(ApiResponse<AiStatusDto>), StatusCodes.Status200OK)]
    public ActionResult<ApiResponse<AiStatusDto>> Status()
    {
        return Ok(ApiResponse<AiStatusDto>.Ok(_ai.GetStatus()));
    }

    [HttpPost("chat")]
    [ProducesResponseType(typeof(ApiResponse<AiChatResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<AiChatResponseDto>>> Chat([FromBody] AiChatRequestDto request, CancellationToken cancellationToken)
    {
        try
        {
            var result = await _ai.ChatAsync(request, cancellationToken);
            return Ok(ApiResponse<AiChatResponseDto>.Ok(result, "AI response generated."));
        }
        catch (Exception ex)
        {
            return MapError(ex);
        }
    }

    [HttpPost("explain")]
    [ProducesResponseType(typeof(ApiResponse<AiChatResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<AiChatResponseDto>>> Explain([FromBody] AiExplainRequestDto request, CancellationToken cancellationToken)
    {
        try
        {
            var result = await _ai.ExplainSimulationAsync(request, cancellationToken);
            return Ok(ApiResponse<AiChatResponseDto>.Ok(result, "Simulation explanation generated."));
        }
        catch (Exception ex)
        {
            return MapError(ex);
        }
    }

    [HttpPost("analyze")]
    [ProducesResponseType(typeof(ApiResponse<AiChatResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<AiChatResponseDto>>> Analyze([FromBody] AiAnalysisRequestDto request, CancellationToken cancellationToken)
    {
        try
        {
            var result = await _ai.AnalyzeComparisonAsync(request, cancellationToken);
            return Ok(ApiResponse<AiChatResponseDto>.Ok(result, "Performance analysis generated."));
        }
        catch (Exception ex)
        {
            return MapError(ex);
        }
    }

    [HttpPost("quiz")]
    [ProducesResponseType(typeof(ApiResponse<AiQuizResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<AiQuizResponseDto>>> Quiz([FromBody] AiQuizRequestDto request, CancellationToken cancellationToken)
    {
        try
        {
            var result = await _ai.GenerateQuizAsync(request, cancellationToken);
            return Ok(ApiResponse<AiQuizResponseDto>.Ok(result, "Quiz generated."));
        }
        catch (Exception ex)
        {
            return MapError(ex);
        }
    }

    private ActionResult MapError(Exception ex)
    {
        if (ex is ArgumentException arg)
            return BadRequest(ApiResponse<object>.Fail("Invalid AI request.", [arg.Message]));

        if (ex is TimeoutException)
            return StatusCode(StatusCodes.Status504GatewayTimeout, ApiResponse<object>.Fail(ex.Message));

        if (ex is InvalidOperationException && ex.Message.Contains("not configured", StringComparison.OrdinalIgnoreCase))
            return StatusCode(StatusCodes.Status503ServiceUnavailable, ApiResponse<object>.Fail(ex.Message));

        if (ex is InvalidOperationException)
            return StatusCode(StatusCodes.Status503ServiceUnavailable, ApiResponse<object>.Fail(ex.Message));

        return StatusCode(StatusCodes.Status500InternalServerError, ApiResponse<object>.Fail("An unexpected AI error occurred."));
    }
}
