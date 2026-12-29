import { apiClient } from "./api";
import type { ApiResponse, RunSimulationRequest, SimulationResult } from "../types";

export type CompareResponse = {
  processes: RunSimulationRequest["processes"];
  results: { algorithm: string; algorithmDisplayName: string; result: SimulationResult }[];
  winners: { metric: string; algorithm: string; value: number }[];
};

export const schedulingService = {
  async run(request: RunSimulationRequest): Promise<SimulationResult> {
    const { data } = await apiClient.post<ApiResponse<SimulationResult>>("/scheduling/run", request);
    if (!data.success || !data.data) {
      throw new Error(data.message || "Simulation failed.");
    }
    return data.data;
  },

  async validate(request: RunSimulationRequest): Promise<{ success: boolean; message: string; errors?: string[] | null }> {
    const { data } = await apiClient.post<ApiResponse<object>>("/scheduling/validate", request);
    return { success: data.success, message: data.message, errors: data.errors };
  },

  async compare(request: { algorithms: string[]; timeQuantum?: number | null; processes: RunSimulationRequest["processes"] }): Promise<CompareResponse> {
    const { data } = await apiClient.post<ApiResponse<CompareResponse>>("/scheduling/compare", request);
    if (!data.success || !data.data) {
      throw new Error(data.message || "Comparison failed.");
    }
    return data.data;
  },
};
