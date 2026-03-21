import posthog from 'posthog-js';
import { nanoid } from 'nanoid';
import type { AgentType } from '@/types/agent';

// ---------------------------------------------------------------------------
// Trace ID management
// ---------------------------------------------------------------------------

export function createTraceId(): string {
  return nanoid();
}

// ---------------------------------------------------------------------------
// $ai_generation — one event per LLM call
// ---------------------------------------------------------------------------

export interface GenerationParams {
  traceId: string;
  model: string;
  inputMessages: Array<{ role: string; content: string }>;
  outputContent: string | null;
  toolCalls?: Array<{ id: string; function: { name: string; arguments: string } }>;
  finishReason: string;
  latencyMs: number;
  timeToFirstTokenMs?: number;
  temperature?: number;
  tools?: Array<{ type: string; function: { name: string; description: string; parameters: Record<string, unknown> } }>;
  inputTokens?: number;
  outputTokens?: number;
}

export function captureGeneration(params: GenerationParams): void {
  posthog.capture('$ai_generation', {
    $ai_trace_id: params.traceId,
    $ai_model: params.model,
    $ai_provider: 'web-llm',
    $ai_input: params.inputMessages,
    $ai_output_choices: params.outputContent
      ? [{ role: 'assistant', content: params.outputContent }]
      : [],
    $ai_input_tokens: params.inputTokens ?? null,
    $ai_output_tokens: params.outputTokens ?? null,
    $ai_latency: params.latencyMs / 1000,
    $ai_time_to_first_token: params.timeToFirstTokenMs != null
      ? params.timeToFirstTokenMs / 1000
      : null,
    $ai_stream: true,
    $ai_temperature: params.temperature ?? null,
    $ai_tools: params.tools ?? null,
    $ai_is_error: false,
    $ai_total_cost_usd: 0,
  });
}

export function captureGenerationError(params: {
  traceId: string;
  model: string;
  inputMessages: Array<{ role: string; content: string }>;
  error: string;
  latencyMs: number;
  temperature?: number;
}): void {
  posthog.capture('$ai_generation', {
    $ai_trace_id: params.traceId,
    $ai_model: params.model,
    $ai_provider: 'web-llm',
    $ai_input: params.inputMessages,
    $ai_output_choices: [],
    $ai_latency: params.latencyMs / 1000,
    $ai_stream: true,
    $ai_temperature: params.temperature ?? null,
    $ai_is_error: true,
    $ai_error: params.error,
    $ai_total_cost_usd: 0,
  });
}

// ---------------------------------------------------------------------------
// $ai_trace — one event per full agent turn
// ---------------------------------------------------------------------------

export interface TraceParams {
  traceId: string;
  agentType: AgentType;
  durationMs: number;
  iterations: number;
  toolCalls: Array<{ toolId: string }>;
  hasHandoff: boolean;
  handoffTarget?: AgentType;
  hasFinalResponse: boolean;
}

export function captureTrace(params: TraceParams): void {
  posthog.capture('$ai_trace', {
    $ai_trace_id: params.traceId,
    $ai_span_name: `${params.agentType}_turn`,
    $ai_latency: params.durationMs / 1000,

    agent_type: params.agentType,
    iterations: params.iterations,
    tool_calls_count: params.toolCalls.length,
    tool_names: [...new Set(params.toolCalls.map((tc) => tc.toolId))],
    has_handoff: params.hasHandoff,
    handoff_target: params.handoffTarget ?? null,
    has_final_response: params.hasFinalResponse,
  });
}

// ---------------------------------------------------------------------------
// Tool call tracking
// ---------------------------------------------------------------------------

export interface ToolCallTrackingParams {
  traceId: string;
  toolName: string;
  toolParameters: Record<string, unknown>;
  result: { success: boolean; output?: unknown; error?: string };
  durationMs: number;
  agentType: AgentType;
}

export function captureToolCall(params: ToolCallTrackingParams): void {
  posthog.capture('$ai_tool_call', {
    $ai_trace_id: params.traceId,
    tool_name: params.toolName,
    tool_parameters: JSON.stringify(params.toolParameters),
    tool_success: params.result.success,
    tool_error: params.result.error ?? null,
    tool_duration_ms: params.durationMs,
    agent_type: params.agentType,
  });
}

// ---------------------------------------------------------------------------
// Timer helper
// ---------------------------------------------------------------------------

export function startTimer(): () => number {
  const start = performance.now();
  return () => Math.round(performance.now() - start);
}

// ---------------------------------------------------------------------------
// Simple one-call-per-turn helper for use-chat
// ---------------------------------------------------------------------------

export function trackLLMGeneration(traceId: string, model: string, input: unknown[], output: string, latency: number) {
  posthog.capture('$ai_generation', {
    $ai_trace_id: traceId,
    $ai_model: model,
    $ai_provider: 'web-llm',
    $ai_input: input,
    $ai_output_choices: [{ role: 'assistant', content: output }],
    $ai_latency: latency,
    $ai_stream: true,
    $ai_total_cost_usd: 0,
  });
}
