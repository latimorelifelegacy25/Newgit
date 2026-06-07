/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RunStatus = 'idle' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface AgentStep {
  step: number;
  thought: string;
  action: 'tool' | 'finish';
  tool_name?: string;
  tool_args?: Record<string, any>;
  observation?: string;
  error?: string;
  timestamp: string;
}

export interface AgentRun {
  id: string;
  objective: string;
  context: Record<string, any>;
  status: RunStatus;
  steps: AgentStep[];
  finalOutcome?: string;
  createdAt: string;
  elapsedSeconds: number;
  config: LLMConfig;
}

export interface ScheduledJob {
  id: string;
  name: string;
  intervalSeconds?: number; // For demo/simulated cron speed
  scheduleType: 'interval' | 'cron'; // 'interval' or 'cron'
  cronExpression?: string; // e.g. "0 9 * * *", "*/5 * * * *", or Celery-style "crontab(minute=0, hour=9, etc.)"
  objective: string;
  lastRunAt?: string;
  nextRunAt: string;
  isActive: boolean;
  runCount: number;
}

export interface WorkspaceFile {
  name: string;
  size: number;
  updatedAt: string;
  content?: string;
}

export type LLMProvider = 'gemini' | 'openai_compatible';

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
  maxSteps: number;
}
