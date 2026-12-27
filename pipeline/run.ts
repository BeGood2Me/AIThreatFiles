import { pipelineConfig } from './config.js';
import { fetchAllSources } from './fetch.js';
import { prefilterItems } from './prefilter.js';
import { ruleFilterBatch } from './filter.js';
import { buildClusters } from './cluster.js';
import { hashUrl, listIncidents, loadSeen, loadSources, loadStats, slugify, writeJson } from './fs-utils.js';

async function main() {
  const started = new Date().toISOString();
  const logDate = started.slice(0, 10);
  const report = {
    startedAt: started,
    dryRun: pipelineConfig.dryRun,
    mode: 'rules' as const,
    fetched: 0,
    prefiltered: 0,
    ruleKept: 0,
    queued: 0,
    failedSources: [] as string[],
    queuePaths: [] as string[],
  };

  const sources = await loadSources();
  let seen = await loadSeen();
  const stats = await loadStats();
  const incidents = await listIncidents();

  const { items, failed } = await fetchAllSources(sources);
  report.fetched = items.length;
  report.failedSources = failed;

  const { kept: prefiltered, seen: newSeen } = prefilterItems(items, seen);
  seen = newSeen;
  report.prefiltered = prefiltered.length;
  console.log(`Prefilter kept ${prefiltered.length} items`);

  if (pipelineConfig.fetchOnly) {
    console.log('Fetch-only mode. Stopping before rule filter.');
    if (!pipelineConfig.dryRun) {
      await writeJson('data/seen.json', seen);
    }
    stats.lastRunAt = started;
    if (!pipelineConfig.dryRun) {
      await writeJson('data/stats.json', stats);
    }
    await writeJson(`logs/${logDate}.json`, report);
    return;
  }

  const filtered = await ruleFilterBatch(prefiltered);
  report.ruleKept = filtered.length;
  console.log(`Rule filter kept ${filtered.length} items`);

  const clusters = buildClusters(filtered, incidents);

  for (const cluster of clusters) {
    const id =
      slugify(cluster.eventKey).slice(0, 48) || hashUrl(cluster.items[0]?.url ?? cluster.eventKey);
    const path = `data/queue/${logDate}/${id}.json`;
    const payload = {
      status: 'pending-review',
      queuedAt: started,
      eventKey: cluster.eventKey,
      existingIncidentSlug: cluster.existingSlug,
      items: cluster.items,
      note: 'Not published. Write or approve an incident file manually before it appears on the site.',
    };

    if (!pipelineConfig.dryRun) {
      await writeJson(path, payload);
    }
    report.queuePaths.push(path);
    report.queued += 1;
    console.log(`Queued: ${path} (${cluster.items.length} source items)`);
  }

  stats.lastRunAt = started;
  if (!pipelineConfig.dryRun) {
    await writeJson('data/seen.json', seen);
    await writeJson('data/stats.json', stats);
  }

  await writeJson(`logs/${logDate}.json`, report);
  console.log(
    `Done. Queued ${report.queued} clusters for review. Nothing published automatically. Dry run: ${pipelineConfig.dryRun}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});