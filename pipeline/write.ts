import { WriteIncidentSchema } from './schema.js';
import { llmJson } from './llm.js';
import { pipelineConfig } from './config.js';
import type { NormalisedItem } from './fetch.js';

const WRITE_SYSTEM = `You write incident files for AI Threat Files in plain English for ordinary readers (about age 12). Never copy sentences from sources. Never invent numbers. If money or people affected are not in sources, use null. For scams include redFlags; otherwise redFlags is []. Never tell people to buy products. Calm tone. Return JSON only.`;

export async function writeIncidentFromSources(items: NormalisedItem[]) {
  const payload = items.map((i) => ({
    title: i.title,
    url: i.url,
    source: i.source,
    publishedAt: i.publishedAt,
    snippet: i.snippet,
    region: i.region,
  }));

  return llmJson({
    model: pipelineConfig.modelWrite,
    system: `${WRITE_SYSTEM}

Schema fields: title (max 70 chars), dek (max 160), summary (150-300 words), whatHappened (3-5 bullets), whoIsAffected, whatStoppedWorking, whatToDo (3-5 steps), redFlags, affectsMe {rating, reason}, trustLabel, aiRole, lifeAreas[], attackType[], targetSector, countries (ISO2), usStates optional, region, moneyLostUSD {amountUSD, originalAmount, originalCurrency} or null, peopleAffected number|null, dateOccurred string|null, sources [{title,publisher,url,date}], relatedGuides [], slugHint, confidence (high|medium|low).`,
    user: JSON.stringify({ sources: payload }),
    schema: WriteIncidentSchema,
  });
}