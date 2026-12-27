import { CLUSTER_WINDOW_DAYS } from './config.js';
import { slugify } from './fs-utils.js';
import { ClusterResultSchema } from './schema.js';
import { llmJson } from './llm.js';
import { pipelineConfig } from './config.js';
import type { NormalisedItem } from './fetch.js';
import type { Incident } from './schema.js';

export type ItemCluster = {
  eventKey: string;
  items: NormalisedItem[];
  existingSlug: string | null;
};

function recentIncidents(incidents: Incident[]): Incident[] {
  const cutoff = Date.now() - CLUSTER_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return incidents.filter((i) => new Date(i.datePublished).getTime() >= cutoff);
}

export async function clusterItem(
  item: NormalisedItem,
  incidents: Incident[],
): Promise<{ eventKey: string; existingSlug: string | null }> {
  const recent = recentIncidents(incidents).map((i) => ({
    slug: i.slug,
    title: i.title,
    datePublished: i.datePublished,
  }));

  const result = await llmJson({
    model: pipelineConfig.modelFilter,
    system:
      'Return JSON {"eventKey": string, "existingSlug": string|null}. eventKey groups the same real-world event (victim + attack + short date window). existingSlug matches a slug from the list if same event, else null.',
    user: JSON.stringify({ item, recentIncidents: recent }),
    schema: ClusterResultSchema,
  });
  return result;
}

export async function buildClusters(
  items: NormalisedItem[],
  incidents: Incident[],
): Promise<ItemCluster[]> {
  const map = new Map<string, ItemCluster>();

  for (const item of items) {
    let eventKey: string;
    let existingSlug: string | null = null;
    try {
      const clustered = await clusterItem(item, incidents);
      eventKey = clustered.eventKey;
      existingSlug = clustered.existingSlug;
    } catch {
      eventKey = slugify(`${item.title}-${item.publishedAt.slice(0, 10)}`);
    }

    const current = map.get(eventKey);
    if (current) {
      current.items.push(item);
    } else {
      map.set(eventKey, { eventKey, items: [item], existingSlug });
    }
  }
  return [...map.values()];
}