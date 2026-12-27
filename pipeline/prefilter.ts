import { ITEM_MAX_AGE_HOURS, SEEN_PRUNE_DAYS } from './config.js';
import { resolvePublisherUrl, type NormalisedItem } from './fetch.js';
import { hashUrl } from './fs-utils.js';
import type { SeenFileSchema } from './schema.js';
import type { z } from 'zod';

type SeenFile = z.infer<typeof SeenFileSchema>;

const KEYWORDS =
  /\b(ai|artificial intelligence|deepfake|voice clone|voice cloning|phishing|ransomware|cyber ?attack|hackers?|scam|malware|chatgpt|llm|generative ai|ai-powered|machine learning)\b/i;

export function pruneSeen(seen: SeenFile): SeenFile {
  const cutoff = Date.now() - SEEN_PRUNE_DAYS * 24 * 60 * 60 * 1000;
  return {
    entries: seen.entries.filter((e) => new Date(e.seenAt).getTime() >= cutoff),
  };
}

export function isRecent(publishedAt: string): boolean {
  const age = Date.now() - new Date(publishedAt).getTime();
  return age <= ITEM_MAX_AGE_HOURS * 60 * 60 * 1000;
}

export async function prefilterItems(items: NormalisedItem[], seen: SeenFile): Promise<{
  kept: NormalisedItem[];
  seen: SeenFile;
}> {
  const seenSet = new Set(seen.entries.map((e) => e.hash));
  const kept: NormalisedItem[] = [];
  const now = new Date().toISOString();

  for (const item of items) {
    if (!isRecent(item.publishedAt)) continue;
    const hash = hashUrl(item.url);
    if (seenSet.has(hash)) continue;
    const text = `${item.title} ${item.snippet}`;
    if (!KEYWORDS.test(text)) continue;
    const resolved = { ...item, url: await resolvePublisherUrl(item.url) };
    kept.push(resolved);
    seenSet.add(hash);
    seen.entries.push({ hash, seenAt: now });
  }

  return { kept, seen: pruneSeen(seen) };
}