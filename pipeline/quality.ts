import { IncidentSchema, WriteIncidentSchema, type Incident } from './schema.js';
import type { z } from 'zod';

type Draft = z.infer<typeof WriteIncidentSchema>;

export function qualityGate(
  draft: Draft,
  sources: Incident['sources'],
): { ok: true; incident: Omit<Incident, 'id' | 'fileNumber' | 'slug' | 'datePublished' | 'dateUpdated'> } | { ok: false; reason: string } {
  const words = draft.summary.trim().split(/\s+/).length;
  if (words < 120) return { ok: false, reason: `Summary too short (${words} words)` };
  if (!sources.length || !sources.every((s) => s.url)) return { ok: false, reason: 'Missing source URL' };
  if (draft.confidence === 'low') return { ok: false, reason: 'Low confidence event' };

  const { confidence: _c, slugHint: _h, ...rest } = draft;
  const parsed = IncidentSchema.partial().safeParse({
    ...rest,
    sources,
    redFlags: rest.redFlags ?? [],
    relatedGuides: rest.relatedGuides ?? [],
  });
  if (!parsed.success) return { ok: false, reason: parsed.error.message };

  return { ok: true, incident: rest };
}