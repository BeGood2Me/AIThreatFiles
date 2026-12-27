import { pipelineConfig } from './config.js';
import { resolvePublisherUrl, type NormalisedItem } from './fetch.js';

const EXCLUDE =
  /\b(opinion|editorial|podcast|how to|gift guide|market forecast|funding round|raises \$\d|series [a-d]|product launch|partners with|why ai will|top \d+|best ai tools|buyer's guide|webinar|white paper)\b/i;

const EVENT =
  /\b(scam|scammed|phishing|smishing|deepfake|voice clone|voice cloning|ransomware|hack|hacked|hacker|breach|breached|stolen|outage|down|attack|attacked|fraud|arrested|indicted|warning|advisory|extortion|impersonat|malware|cyberattack|data (theft|leak|breach)|lockbit|blackmail)\b/i;

const AI =
  /\b(\bai\b|artificial intelligence|deepfake|voice clone|chatgpt|openai|llm|generative ai|machine learning|ai-powered|ai powered)\b/i;

const ESSENTIAL =
  /\b(bank|payment|power grid|electricity|hospital|healthcare|water|ransom|telecom|airline|airport)\b/i;

function ruleRelevant(item: NormalisedItem): { relevant: boolean; reason: string } {
  const text = `${item.title} ${item.snippet}`;
  if (EXCLUDE.test(text)) {
    return { relevant: false, reason: 'Looks like opinion, marketing, or general news.' };
  }
  if (!EVENT.test(text)) {
    return { relevant: false, reason: 'No clear event or warning signal in title or snippet.' };
  }

  const official = item.sourceWeight >= 0.9;
  const aiMention = AI.test(text);
  const essentialHit = ESSENTIAL.test(text);

  if (official && EVENT.test(text)) {
    return { relevant: true, reason: 'Official or high-trust source reporting an event or warning.' };
  }
  if (aiMention && EVENT.test(text)) {
    return { relevant: true, reason: 'AI or cyber event language in the report.' };
  }
  if (essentialHit && EVENT.test(text) && (aiMention || /cyber|ransom|outage|breach/i.test(text))) {
    return { relevant: true, reason: 'Essential service hit by a cyber event.' };
  }

  return { relevant: false, reason: 'Does not meet non-AI relevance rules (needs AI/cyber + event, or official source).' };
}

export async function ruleFilterBatch(items: NormalisedItem[]): Promise<NormalisedItem[]> {
  const cap = pipelineConfig.maxItemsPerRun;
  const kept: NormalisedItem[] = [];

  for (const item of items) {
    if (kept.length >= cap) break;
    const { relevant, reason } = ruleRelevant(item);
    if (!relevant) continue;
    try {
      const resolved = { ...item, url: await resolvePublisherUrl(item.url) };
      kept.push(resolved);
      console.log(`Keep: ${item.title.slice(0, 60)}… (${reason})`);
    } catch (error) {
      console.warn(`Filter skip: ${item.title}`, error instanceof Error ? error.message : error);
    }
  }
  return kept;
}