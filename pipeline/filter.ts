import { AiFilterResultSchema } from './schema.js';
import { llmJson, roughTokens } from './llm.js';
import { pipelineConfig } from './config.js';
import { resolvePublisherUrl, type NormalisedItem } from './fetch.js';

const SYSTEM = `You filter news for AI Threat Files. Return JSON: {"relevant": boolean, "reason": string}.
Relevant: a real event, warning, or official advisory where AI was used to attack, scam, or disrupt; AI systems were attacked; or a major cyberattack on essential services (banks, payments, power, water, health, food, transport, telecoms) where AI use is reported or suspected.
Not relevant: opinion, product launches, vendor marketing, funding, generic think pieces.`;

export async function aiFilterItem(item: NormalisedItem): Promise<{ relevant: boolean; reason: string }> {
  const user = JSON.stringify({
    title: item.title,
    snippet: item.snippet.slice(0, 500),
    source: item.source,
    region: item.region,
  });
  const result = await llmJson({
    model: pipelineConfig.modelFilter,
    system: SYSTEM,
    user,
    schema: AiFilterResultSchema,
  });
  roughTokens(user);
  return result;
}

export async function aiFilterBatch(items: NormalisedItem[]): Promise<NormalisedItem[]> {
  const cap = pipelineConfig.maxItemsPerRun;
  const slice = items.slice(0, cap);
  const kept: NormalisedItem[] = [];

  for (const item of slice) {
    try {
      const resolved = { ...item, url: await resolvePublisherUrl(item.url) };
      const { relevant, reason } = await aiFilterItem(resolved);
      if (relevant) {
        kept.push(resolved);
        console.log(`Keep: ${item.title.slice(0, 60)}… (${reason.slice(0, 80)})`);
      }
    } catch (error) {
      console.warn(`Filter skip: ${item.title}`, error instanceof Error ? error.message : error);
    }
  }
  return kept;
}