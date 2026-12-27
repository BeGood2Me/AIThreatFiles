import { CLUSTER_WINDOW_DAYS } from './config.js';
import { slugify } from './fs-utils.js';
import type { NormalisedItem } from './fetch.js';
import type { Incident } from './schema.js';

export type ItemCluster = {
  eventKey: string;
  items: NormalisedItem[];
  existingSlug: string | null;
};

const STOP = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'after',
  'says',
  'said',
  'over',
  'into',
  'about',
  'amid',
  'its',
  'are',
  'was',
  'has',
  'have',
  'new',
]);

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleTokens(title: string): string[] {
  return normalizeTitle(title)
    .split(' ')
    .filter((w) => w.length > 2 && !STOP.has(w));
}

export function titleSimilarity(a: string, b: string): number {
  const ta = new Set(titleTokens(a));
  const tb = new Set(titleTokens(b));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const w of ta) if (tb.has(w)) inter += 1;
  return inter / Math.max(ta.size, tb.size);
}

function eventKeyFromTitle(title: string, date: string): string {
  return slugify(`${titleTokens(title).slice(0, 8).join('-')}-${date.slice(0, 10)}`);
}

function recentIncidents(incidents: Incident[]): Incident[] {
  const cutoff = Date.now() - CLUSTER_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return incidents.filter((i) => new Date(i.datePublished).getTime() >= cutoff);
}

function matchExisting(title: string, incidents: Incident[]): string | null {
  let best: { slug: string; score: number } | null = null;
  for (const inc of incidents) {
    const score = titleSimilarity(title, inc.title);
    if (score >= 0.55 && (!best || score > best.score)) {
      best = { slug: inc.slug, score };
    }
  }
  return best?.slug ?? null;
}

export function buildClusters(items: NormalisedItem[], incidents: Incident[]): ItemCluster[] {
  const recent = recentIncidents(incidents);
  const clusters: ItemCluster[] = [];

  for (const item of items) {
    const existingSlug = matchExisting(item.title, recent);
    let merged = false;

    for (const cluster of clusters) {
      const head = cluster.items[0];
      if (!head) continue;
      if (titleSimilarity(head.title, item.title) >= 0.55) {
        cluster.items.push(item);
        merged = true;
        break;
      }
    }

    if (!merged) {
      const eventKey = eventKeyFromTitle(item.title, item.publishedAt);
      clusters.push({
        eventKey,
        items: [item],
        existingSlug,
      });
    }
  }

  return clusters;
}