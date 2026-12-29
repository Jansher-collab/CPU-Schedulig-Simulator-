using CpuScheduling.Application.DTOs;
using CpuScheduling.Core.Enums;

namespace CpuScheduling.Application.Interfaces;

public interface ISchedulingService
{
    SimulationResultDto Run(RunSimulationRequestDto request);
    CompareResponseDto Compare(CompareRequestDto request);
}
