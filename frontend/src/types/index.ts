export type NavItem = {
  label: string;
  path: string;
  icon: string;
  description?: string;
};

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T | null;
  errors?: string[] | null;
};

export type HealthCheck = {
  status: string;
  service: string;
  timestampUtc: string;
  version: string;
  database: {
    name: string;
    collection: string;
    configured: boolean;
    connected: boolean;
    message: string;
  };
};

export type AlgorithmCode = "FCFS" | "SJF" | "SRTF" | "PRIORITY_NP" | "PRIORITY_P" | "RR";

export type ProcessInput = {
  processId: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
};

export type RunSimulationRequest = {
  algorithm: AlgorithmCode;
  timeQuantum?: number | null;
  processes: ProcessInput[];
};

export type ExecutionSegment = {
  processId: string;
  processName: string;
  startTime: number;
  endTime: number;
  isIdle: boolean;
};

export type ProcessResult = {
  processId: string;
  processName: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
  responseTime: number;
};

export type ScheduleMetrics = {
  averageWaitingTime: number;
  averageTurnaroundTime: number;
  averageResponseTime: number;
  cpuUtilization: number;
  throughput: number;
  contextSwitches: number;
  totalBusyTime: number;
  totalIdleTime: number;
  totalTime: number;
};

export type SimulationResult = {
  algorithm: AlgorithmCode;
  algorithmDisplayName: string;
  timeQuantum?: number | null;
  processes: ProcessInput[];
  ganttChart: ExecutionSegment[];
  processResults: ProcessResult[];
  metrics: ScheduleMetrics;
};
