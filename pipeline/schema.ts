import { z } from 'zod';

export const TrustLabel = z.enum(['Confirmed', 'Claimed', 'Reported', 'Unconfirmed', 'Advisory']);
export const AffectsMe = z.enum(['Wide', 'Some', 'Narrow', 'Watch']);
export const LifeArea = z.enum([
  'money-and-banks',
  'power-and-water',
  'health',
  'shopping-and-food',
  'travel-and-transport',
  'phones-and-internet',
  'work-and-business',
  'government-and-public-services',
  'schools',
  'family-and-personal',
]);
export const AttackType = z.enum([
  'voice-cloning',
  'deepfake-video',
  'ai-phishing',
  'ai-malware',
  'ransomware',
  'agent-attack',
  'data-theft',
  'supply-chain',
  'fraud-and-scam',
  'disinformation',
  'attack-on-ai-system',
  'outage',
]);
export const TargetSector = z.enum([
  'banking',
  'payments',
  'energy',
  'water',
  'healthcare',
  'retail',
  'food',
  'transport',
  'telecoms',
  'government',
  'education',
  'tech',
  'consumers',
  'other',
]);
export const Region = z.enum(['us', 'europe', 'world']);

export const SourceRef = z.object({
  title: z.string().min(1),
  publisher: z.string().min(1),
  url: z.string().url(),
  date: z.string().min(1),
});

export const AffectsMeBlock = z.object({
  rating: AffectsMe,
  reason: z.string().min(1),
});

export const MoneyLost = z
  .object({
    amountUSD: z.number().nullable(),
    originalAmount: z.number().nullable().optional(),
    originalCurrency: z.string().nullable().optional(),
  })
  .nullable();

export const IncidentSchema = z.object({
  id: z.string().min(1),
  fileNumber: z.string().regex(/^ATF-\d{4}-\d{4}$/),
  slug: z.string().min(1),
  title: z.string().max(70),
  dek: z.string().max(160),
  summary: z.string().min(120).max(2000),
  whatHappened: z.array(z.string().min(1)).min(3).max(5),
  whoIsAffected: z.string().min(1),
  whatStoppedWorking: z.string().min(1),
  whatToDo: z.array(z.string().min(1)).min(3).max(5),
  redFlags: z.array(z.string().min(1)).max(5),
  affectsMe: AffectsMeBlock,
  trustLabel: TrustLabel,
  aiRole: z.string().min(1),
  lifeAreas: z.array(LifeArea).min(1),
  attackType: z.array(AttackType).min(1),
  targetSector: TargetSector,
  countries: z.array(z.string().length(2)),
  usStates: z.array(z.string()).optional(),
  region: Region,
  moneyLostUSD: MoneyLost,
  peopleAffected: z.number().nullable(),
  dateOccurred: z.string().nullable(),
  datePublished: z.string().min(1),
  dateUpdated: z.string().min(1),
  sources: z.array(SourceRef).min(1),
  relatedGuides: z.array(z.string()).default([]),
});

export type Incident = z.infer<typeof IncidentSchema>;

export const FeedSourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string().url(),
  type: z.enum(['google-news-rss', 'rss']),
  region: Region,
  weight: z.number().min(0).max(1),
  enabled: z.boolean().default(true),
});

export const SourcesFileSchema = z.object({
  sources: z.array(FeedSourceSchema),
});

export const SeenFileSchema = z.object({
  entries: z.array(
    z.object({
      hash: z.string(),
      seenAt: z.string(),
    }),
  ),
});

export const StatsFileSchema = z.object({
  year: z.number(),
  nextFileNumber: z.number().int().positive(),
  totalIncidents: z.number().int().nonnegative(),
  totalMoneyLostUSD: z.number().nonnegative(),
  countriesAffected: z.array(z.string()),
  lastRunAt: z.string().nullable(),
});

export const AiFilterResultSchema = z.object({
  relevant: z.boolean(),
  reason: z.string(),
});

export const ClusterResultSchema = z.object({
  eventKey: z.string().min(1),
  existingSlug: z.string().nullable(),
});

export const WriteIncidentSchema = IncidentSchema.omit({
  id: true,
  fileNumber: true,
  slug: true,
  datePublished: true,
  dateUpdated: true,
}).extend({
  slugHint: z.string().optional(),
  confidence: z.enum(['high', 'medium', 'low']),
});