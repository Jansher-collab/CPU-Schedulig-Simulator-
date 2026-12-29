using FluentValidation;

namespace CpuScheduling.Application.DTOs;

public class RunSimulationRequestValidator : AbstractValidator<RunSimulationRequestDto>
{
    private static readonly HashSet<string> AllowedAlgorithms = new(StringComparer.OrdinalIgnoreCase)
    {
        "FCFS", "SJF", "SRTF", "PRIORITY_NP", "PRIORITY_P", "RR",
        "PriorityNonPreemptive", "PriorityPreemptive", "RoundRobin"
    };

    public RunSimulationRequestValidator()
    {
        RuleFor(x => x.Algorithm)
            .NotEmpty().WithMessage("Algorithm is required.")
            .Must(a => AllowedAlgorithms.Contains(a.Trim()))
            .WithMessage("Algorithm must be one of: FCFS, SJF, SRTF, PRIORITY_NP, PRIORITY_P, RR.");

        RuleFor(x => x.Processes)
            .NotNull().WithMessage("Process list is required.")
            .NotEmpty().WithMessage("At least one process is required.");

        RuleFor(x => x.Processes)
            .Must(list => list == null || list.Select(p => p.ProcessId?.Trim().ToUpperInvariant()).Distinct().Count() == list.Count)
            .WithMessage("Process IDs must be unique.");

        RuleForEach(x => x.Processes).ChildRules(p =>
        {
            p.RuleFor(x => x.ProcessId)
                .NotEmpty().WithMessage("Process ID is required.");
            p.RuleFor(x => x.ArrivalTime)
                .GreaterThanOrEqualTo(0).WithMessage("Arrival time must be a non-negative integer.");
            p.RuleFor(x => x.BurstTime)
                .GreaterThan(0).WithMessage("Burst time must be a positive integer.");
        });

        When(x => string.Equals(x.Algorithm?.Trim(), "RR", StringComparison.OrdinalIgnoreCase)
                  || string.Equals(x.Algorithm?.Trim(), "RoundRobin", StringComparison.OrdinalIgnoreCase), () =>
        {
            RuleFor(x => x.TimeQuantum)
                .NotNull().WithMessage("Time quantum is required for Round Robin.")
                .GreaterThan(0).WithMessage("Time quantum must be a positive integer.");
        });

        When(x => x.TimeQuantum.HasValue, () =>
        {
            RuleFor(x => x.TimeQuantum!.Value)
                .GreaterThan(0).WithMessage("Time quantum must be a positive integer.");
        });
    }
}
