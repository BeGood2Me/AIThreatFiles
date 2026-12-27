import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ROOT } from './config.js';
import { IncidentSchema, SeenFileSchema, SourcesFileSchema, StatsFileSchema, type Incident } from './schema.js';

export function hashUrl(url: string): string {
  return createHash('sha256').update(url.trim().toLowerCase()).digest('hex').slice(0, 24);
}

export async function readJson<T>(path: string): Promise<T> {
  const raw = await readFile(join(ROOT, path), 'utf8');
  return JSON.parse(raw) as T;
}

export async function writeJson(path: string, data: unknown): Promise<void> {
  const full = join(ROOT, path);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

export async function loadSources() {
  const data = await readJson<unknown>('data/sources.json');
  return SourcesFileSchema.parse(data).sources.filter((s) => s.enabled);
}

export async function loadSeen() {
  try {
    const data = await readJson<unknown>('data/seen.json');
    return SeenFileSchema.parse(data);
  } catch {
    return { entries: [] };
  }
}

export async function loadStats() {
  try {
    const data = await readJson<unknown>('data/stats.json');
    return StatsFileSchema.parse(data);
  } catch {
    const year = new Date().getUTCFullYear();
    return {
      year,
      nextFileNumber: 1,
      totalIncidents: 0,
      totalMoneyLostUSD: 0,
      countriesAffected: [],
      lastRunAt: null,
    };
  }
}

export async function listIncidents(): Promise<Incident[]> {
  const base = join(ROOT, 'data', 'incidents');
  const incidents: Incident[] = [];
  async function walk(dir: string) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name.endsWith('.json')) {
        const raw = await readFile(full, 'utf8');
        incidents.push(IncidentSchema.parse(JSON.parse(raw)));
      }
    }
  }
  await walk(base);
  return incidents;
}

export function incidentPath(incident: Pick<Incident, 'slug' | 'datePublished'>): string {
  const d = new Date(incident.datePublished);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `data/incidents/${y}/${m}/${incident.slug}.json`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}