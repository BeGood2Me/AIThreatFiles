import { XMLParser } from 'fast-xml-parser';
import { FETCH_TIMEOUT_MS, PER_HOST_DELAY_MS, USER_AGENT } from './config.js';
import type { FeedSourceSchema } from './schema.js';
import type { z } from 'zod';

export type FeedSource = z.infer<typeof FeedSourceSchema>;

export type NormalisedItem = {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  snippet: string;
  region: FeedSource['region'];
  sourceWeight: number;
};

const hostLastFetch = new Map<string, number>();

async function politeFetch(url: string): Promise<Response> {
  const host = new URL(url).host;
  const last = hostLastFetch.get(host) ?? 0;
  const wait = Math.max(0, PER_HOST_DELAY_MS - (Date.now() - last));
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  hostLastFetch.set(host, Date.now());

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, application/xml, text/xml, */*' },
      redirect: 'follow',
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function resolvePublisherUrl(url: string): Promise<string> {
  if (!url.includes('news.google.com')) return url;
  try {
    const res = await politeFetch(url);
    const finalUrl = res.url;
    if (!finalUrl.includes('news.google.com')) return finalUrl;
    const html = await res.text();
    const match = html.match(/href="(https?:\/\/[^"]+)"/i);
    if (match && !match[1].includes('google.com')) return match[1];
  } catch {
    /* keep original */
  }
  return url;
}

function itemsFromXml(xml: string): Array<Record<string, unknown>> {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
  const doc = parser.parse(xml) as Record<string, unknown>;
  const channel = (doc.rss as { channel?: { item?: unknown } })?.channel;
  if (!channel?.item) return [];
  const items = channel.item;
  return Array.isArray(items) ? items : [items as Record<string, unknown>];
}

function textField(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (v && typeof v === 'object' && '#' in v) return String((v as { '#': string })['#']).trim();
  return '';
}

export async function fetchSource(source: FeedSource): Promise<NormalisedItem[]> {
  const res = await politeFetch(source.url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const rawItems = itemsFromXml(xml);
  const out: NormalisedItem[] = [];

  for (const item of rawItems) {
    const title = textField(item.title);
    let url = textField(item.link);
    const pub = textField(item.pubDate);
    const snippet = textField(item.description) || textField((item as { summary?: unknown }).summary);
    if (!title || !url) continue;
    const publishedAt = pub ? new Date(pub).toISOString() : new Date().toISOString();
    out.push({
      title,
      url,
      source: source.name,
      publishedAt,
      snippet: snippet.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      region: source.region,
      sourceWeight: source.weight,
    });
  }
  return out;
}

export async function fetchAllSources(
  sources: FeedSource[],
): Promise<{ items: NormalisedItem[]; failed: string[] }> {
  const items: NormalisedItem[] = [];
  const failed: string[] = [];
  for (const source of sources) {
    try {
      const batch = await fetchSource(source);
      items.push(...batch);
      console.log(`Fetched ${batch.length} from ${source.name}`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      failed.push(`${source.name}: ${msg}`);
      console.warn(`Skipped ${source.name}: ${msg}`);
    }
  }
  return { items, failed };
}