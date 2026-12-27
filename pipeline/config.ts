import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '.env') });

export const ROOT = process.cwd();
export const USER_AGENT = 'AIThreatFilesBot/1.0 (+https://aithreatfiles.com)';
export const FETCH_TIMEOUT_MS = 15_000;
export const PER_HOST_DELAY_MS = 1_000;
export const ITEM_MAX_AGE_HOURS = 72;
export const SEEN_PRUNE_DAYS = 90;
export const CLUSTER_WINDOW_DAYS = 14;

export function env(name: string, fallback = ''): string {
  return process.env[name] ?? fallback;
}

export const pipelineConfig = {
  openaiApiKey: env('OPENAI_API_KEY'),
  modelFilter: env('LLM_MODEL_FILTER', 'gpt-4.1-mini'),
  modelWrite: env('LLM_MODEL_WRITE', 'gpt-4.1'),
  maxItemsPerRun: Number(env('MAX_ITEMS_PER_RUN', '150')),
  dryRun: process.argv.includes('--dry-run'),
  fetchOnly: process.argv.includes('--fetch-only'),
};