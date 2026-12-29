using CpuScheduling.Application.DTOs;
using CpuScheduling.Application.Interfaces;
using CpuScheduling.Application.Services;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace CpuScheduling.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<ISchedulingService, SchedulingService>();
        services.AddValidatorsFromAssemblyContaining<RunSimulationRequestValidator>();
        return services;
    }
}
