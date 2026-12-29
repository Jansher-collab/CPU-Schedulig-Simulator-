import { apiClient } from "./api";
import type { ApiResponse, HealthCheck } from "../types";

export const healthService = {
  async get(): Promise<HealthCheck | null> {
    const { data } = await apiClient.get<ApiResponse<HealthCheck>>("/health");
    return data.data;
  },
};
