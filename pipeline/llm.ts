import OpenAI from 'openai';
import { z } from 'zod';
import type { ZodType } from 'zod';
import { pipelineConfig } from './config.js';

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!pipelineConfig.openaiApiKey) {
    throw new Error('OPENAI_API_KEY is not set');
  }
  if (!client) {
    client = new OpenAI({ apiKey: pipelineConfig.openaiApiKey });
  }
  return client;
}

export async function llmJson<T>({
  model,
  system,
  user,
  schema,
}: {
  model: string;
  system: string;
  user: string;
  schema: ZodType<T>;
}): Promise<T> {
  const openai = getClient();
  const attempts = [
    { user, extra: '' },
    { user, extra: '\n\nReturn only valid JSON matching the schema. No markdown.' },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      const response = await openai.chat.completions.create({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: attempt.user + attempt.extra },
        ],
      });
      const text = response.choices[0]?.message?.content?.trim();
      if (!text) throw new Error('Empty LLM response');
      const parsed = JSON.parse(text) as unknown;
      return schema.parse(parsed);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export function estimateCostUsd(inputTokens: number, outputTokens: number, model: string): number {
  const rates: Record<string, { in: number; out: number }> = {
    'gpt-4.1-mini': { in: 0.4 / 1_000_000, out: 1.6 / 1_000_000 },
    'gpt-4.1': { in: 2 / 1_000_000, out: 8 / 1_000_000 },
  };
  const rate = rates[model] ?? rates['gpt-4.1-mini'];
  return inputTokens * rate.in + outputTokens * rate.out;
}

export const tokenEstimate = { input: 0, output: 0 };

export function roughTokens(text: string): number {
  return Math.ceil(text.length / 4);
}