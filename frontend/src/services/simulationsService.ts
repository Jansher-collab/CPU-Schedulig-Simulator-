import { apiClient } from "./api";
import type { ApiResponse } from "../types";

export type SimulationSummary = {
  id: string;
  name: string;
  algorithm: string;
  algorithmDisplayName: string;
  timeQuantum?: number | null;
  processCount: number;
  averageWaitingTime: number;
  averageTurnaroundTime: number;
  averageResponseTime: number;
  cpuUtilization: number;
  throughput: number;
  contextSwitches: number;
  createdAt: string;
};

export type SimulationDetail = SimulationSummary & {
  totalBusyTime: number;
  totalIdleTime: number;
  totalTime: number;
  notes?: string | null;
  processes: { processId: string; arrivalTime: number; burstTime: number; priority: number }[];
  ganttChart: { processId: string; processName: string; startTime: number; endTime: number; isIdle: boolean }[];
  processResults: { processId: string; processName: string; arrivalTime: number; burstTime: number; priority: number; completionTime: number; turnaroundTime: number; waitingTime: number; responseTime: number }[];
};

export type PagedResult<T> = { items: T[]; page: number; pageSize: number; totalCount: number; totalPages: number };

export type DashboardStats = {
  totalSimulations: number;
  averageWaitingTime: number;
  averageTurnaroundTime: number;
  averageCpuUtilization: number;
  mostUsedAlgorithm: string | null;
  algorithmUsage: { algorithm: string; label: string; count: number }[];
  recentSimulations: { id: string; name: string; algorithm: string; averageWaitingTime: number; averageTurnaroundTime: number; cpuUtilization: number; createdAt: string }[];
};

export const simulationsService = {
  async list(params: { search?: string; algorithm?: string; fromUtc?: string; toUtc?: string; sort?: string; page?: number; pageSize?: number }) {
    const { data } = await apiClient.get<ApiResponse<PagedResult<SimulationSummary>>>("/simulations", { params });
    if (!data.data) throw new Error(data.message || "Failed to load simulations.");
    return data.data;
  },
  async stats() {
    const { data } = await apiClient.get<ApiResponse<DashboardStats>>("/simulations/stats");
    if (!data.data) throw new Error(data.message || "Failed to load stats.");
    return data.data;
  },
  async getById(id: string) {
    const { data } = await apiClient.get<ApiResponse<SimulationDetail>>(`/simulations/${id}`);
    if (!data.data) throw new Error(data.message || "Simulation not found.");
    return data.data;
  },
  async save(payload: unknown) {
    const { data } = await apiClient.post<ApiResponse<SimulationDetail>>("/simulations", payload);
    if (!data.data) throw new Error(data.message || "Failed to save simulation.");
    return data.data;
  },
  async remove(id: string) {
    const { data } = await apiClient.delete<ApiResponse<object>>(`/simulations/${id}`);
    if (!data.success) throw new Error(data.message || "Failed to delete simulation.");
    return true;
  },
};
