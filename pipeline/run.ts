import { pipelineConfig } from './config.js';
import { fetchAllSources } from './fetch.js';
import { prefilterItems } from './prefilter.js';
import { aiFilterBatch } from './filter.js';
import { buildClusters } from './cluster.js';
import { writeIncidentFromSources } from './write.js';
import { qualityGate } from './quality.js';
import {
  hashUrl,
  incidentPath,
  listIncidents,
  loadSeen,
  loadSources,
  loadStats,
  slugify,
  writeJson,
} from './fs-utils.js';
import { IncidentSchema, type Incident } from './schema.js';
import type { NormalisedItem } from './fetch.js';

function sourceRefs(items: NormalisedItem[]): Incident['sources'] {
  return items.map((i) => ({
    title: i.title,
    publisher: i.source,
    url: i.url,
    date: i.publishedAt.slice(0, 10),
  }));
}

function allocateFileNumber(stats: Awaited<ReturnType<typeof loadStats>>, year: number): string {
  if (stats.year !== year) {
    stats.year = year;
    stats.nextFileNumber = 1;
  }
  const num = String(stats.nextFileNumber).padStart(4, '0');
  stats.nextFileNumber += 1;
  return `ATF-${year}-${num}`;
}

async function main() {
  const started = new Date().toISOString();
  const logDate = started.slice(0, 10);
  const report = {
    startedAt: started,
    dryRun: pipelineConfig.dryRun,
    fetched: 0,
    prefiltered: 0,
    aiKept: 0,
    published: 0,
    updated: 0,
    rejected: 0,
    failedSources: [] as string[],
    rejectedItems: [] as { title: string; reason: string }[],
    estimatedCostUsd: 0,
  };

  const sources = await loadSources();
  let seen = await loadSeen();
  const stats = await loadStats();
  let incidents = await listIncidents();

  const { items, failed } = await fetchAllSources(sources);
  report.fetched = items.length;
  report.failedSources = failed;

  const { kept: prefiltered, seen: newSeen } = await prefilterItems(items, seen);
  seen = newSeen;
  report.prefiltered = prefiltered.length;
  console.log(`Prefilter kept ${prefiltered.length} items`);

  if (pipelineConfig.fetchOnly) {
    console.log('Fetch-only mode. Stopping before AI steps.');
    if (!pipelineConfig.dryRun) {
      await writeJson('data/seen.json', seen);
    }
    await writeJson(`logs/${logDate}.json`, report);
    return;
  }

  if (!pipelineConfig.openaiApiKey) {
    console.error('OPENAI_API_KEY is not set. Add it to .env locally or GitHub Actions secrets.');
    process.exit(1);
  }

  const filtered = await aiFilterBatch(prefiltered);
  report.aiKept = filtered.length;

  const clusters = await buildClusters(filtered, incidents);
  const now = new Date().toISOString();
  const year = new Date().getUTCFullYear();

  for (const cluster of clusters) {
    const refs = sourceRefs(cluster.items);
    try {
      const draft = await writeIncidentFromSources(cluster.items);
      const gate = qualityGate(draft, refs);
      if (!gate.ok) {
        report.rejected += 1;
        report.rejectedItems.push({ title: cluster.items[0]?.title ?? cluster.eventKey, reason: gate.reason });
        const reviewId = slugify(cluster.eventKey).slice(0, 40) || hashUrl(cluster.items[0]?.url ?? cluster.eventKey);
        if (!pipelineConfig.dryRun) {
          await writeJson(`data/review/${logDate}-${reviewId}.json`, {
            reason: gate.reason,
            items: cluster.items,
            draft,
          });
        }
        continue;
      }

      let incident: Incident;
      const existing = cluster.existingSlug
        ? incidents.find((i) => i.slug === cluster.existingSlug)
        : undefined;

      if (existing) {
        const mergedSources = [...existing.sources];
        for (const ref of refs) {
          if (!mergedSources.some((s) => hashUrl(s.url) === hashUrl(ref.url))) mergedSources.push(ref);
        }
        incident = {
          ...existing,
          ...gate.incident,
          sources: mergedSources,
          dateUpdated: now,
        };
        report.updated += 1;
      } else {
        const slugBase = draft.slugHint || slugify(draft.title);
        const slug = `${slugBase}-${year}`.slice(0, 90);
        incident = {
          id: slug,
          fileNumber: allocateFileNumber(stats, year),
          slug,
          ...gate.incident,
          sources: refs,
          datePublished: now,
          dateUpdated: now,
        };
        report.published += 1;
      }

      IncidentSchema.parse(incident);
      incidents = incidents.filter((i) => i.slug !== incident.slug);
      incidents.push(incident);

      if (!pipelineConfig.dryRun) {
        await writeJson(incidentPath(incident), incident);
      }
      console.log(`${existing ? 'Updated' : 'Published'}: ${incident.slug}`);
    } catch (error) {
      report.rejected += 1;
      const reason = error instanceof Error ? error.message : String(error);
      report.rejectedItems.push({ title: cluster.items[0]?.title ?? cluster.eventKey, reason });
      console.warn(`Cluster failed: ${reason}`);
    }
  }

  stats.totalIncidents = incidents.length;
  stats.lastRunAt = now;
  const countries = new Set<string>();
  let money = 0;
  for (const inc of incidents) {
    for (const c of inc.countries) countries.add(c);
    const usd = inc.moneyLostUSD?.amountUSD;
    if (typeof usd === 'number') money += usd;
  }
  stats.countriesAffected = [...countries].sort();
  stats.totalMoneyLostUSD = money;

  if (!pipelineConfig.dryRun) {
    await writeJson('data/seen.json', seen);
    await writeJson('data/stats.json', stats);
  }

  await writeJson(`logs/${logDate}.json`, report);
  console.log(
    `Done. New ${report.published}, updated ${report.updated}, rejected ${report.rejected}. Dry run: ${pipelineConfig.dryRun}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});