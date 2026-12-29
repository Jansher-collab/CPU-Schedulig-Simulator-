import { apiClient } from "./api";
import type { ApiResponse } from "../types";
import type { SimulationResult } from "../types";
import type { CompareResponse } from "./schedulingService";

export type AiStatus = { configured: boolean; model: string; message: string };
export type AiChatMessage = { role: "user" | "assistant"; content: string };
export type AiChatResponse = { reply: string; model: string; generatedAtUtc: string };
export type AiQuizQuestion = { question: string; options: string[]; correctOptionIndex: number; explanation: string };
export type AiQuizResponse = { topic: string; difficulty: string; questions: AiQuizQuestion[] };

export const aiService = {
  async status(): Promise<AiStatus> {
    const { data } = await apiClient.get<ApiResponse<AiStatus>>("/ai/status");
    if (!data.data) throw new Error(data.message || "Failed to load AI status.");
    return data.data;
  },
  async chat(message: string, history: AiChatMessage[]): Promise<AiChatResponse> {
    const { data } = await apiClient.post<ApiResponse<AiChatResponse>>("/ai/chat", { message, history });
    if (!data.data) throw new Error(data.message || "AI request failed.");
    return data.data;
  },
  async explain(result: SimulationResult): Promise<AiChatResponse> {
    const { data } = await apiClient.post<ApiResponse<AiChatResponse>>("/ai/explain", { result });
    if (!data.data) throw new Error(data.message || "Failed to explain simulation.");
    return data.data;
  },
  async analyze(comparison: CompareResponse): Promise<AiChatResponse> {
    const { data } = await apiClient.post<ApiResponse<AiChatResponse>>("/ai/analyze", { comparison });
    if (!data.data) throw new Error(data.message || "Failed to analyze comparison.");
    return data.data;
  },
  async quiz(input: { topic: string; difficulty: string; questionCount: number }): Promise<AiQuizResponse> {
    const { data } = await apiClient.post<ApiResponse<AiQuizResponse>>("/ai/quiz", input);
    if (!data.data) throw new Error(data.message || "Failed to generate quiz.");
    return data.data;
  },
};
