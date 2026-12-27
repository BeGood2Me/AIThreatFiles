import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const queries = [
  'AI phishing',
  'deepfake scam',
  'AI scam',
  'voice cloning scam',
  'AI cyberattack',
  'AI-powered attack',
  'AI hackers bank',
  'AI attack power grid',
  'AI ransomware',
  'AI agent hack',
  'deepfake fraud company',
  'cyberattack outage AI',
];

const googleRegions = [
  { id: 'us', region: 'us', hl: 'en-US', gl: 'US', ceid: 'US:en' },
  { id: 'gb', region: 'europe', hl: 'en-GB', gl: 'GB', ceid: 'GB:en' },
  { id: 'ie', region: 'europe', hl: 'en-IE', gl: 'IE', ceid: 'IE:en' },
  { id: 'ca', region: 'world', hl: 'en-CA', gl: 'CA', ceid: 'CA:en' },
  { id: 'au', region: 'world', hl: 'en-AU', gl: 'AU', ceid: 'AU:en' },
  { id: 'in', region: 'world', hl: 'en-IN', gl: 'IN', ceid: 'IN:en' },
  { id: 'sg', region: 'world', hl: 'en-SG', gl: 'SG', ceid: 'SG:en' },
];

const sources = [];

for (const q of queries) {
  const encoded = encodeURIComponent(q).replace(/%20/g, '+');
  for (const gr of googleRegions) {
    sources.push({
      id: `google-${gr.id}-${slug(q)}`,
      name: `Google News: ${q} (${gr.id.toUpperCase()})`,
      url: `https://news.google.com/rss/search?q=${encoded}+when:2d&hl=${gr.hl}&gl=${gr.gl}&ceid=${gr.ceid}`,
      type: 'google-news-rss',
      region: gr.region,
      weight: gr.id === 'us' ? 0.85 : gr.region === 'europe' ? 0.8 : 0.75,
      enabled: true,
    });
  }
}

sources.push(
  {
    id: 'fbi-ic3-psa',
    name: 'FBI IC3 public service announcements',
    url: 'https://www.ic3.gov/PSA/RSS',
    type: 'rss',
    region: 'us',
    weight: 0.95,
    enabled: true,
  },
  {
    id: 'fbi-national-press',
    name: 'FBI national press releases',
    url: 'https://www.fbi.gov/feeds/national-press-releases/rss.xml',
    type: 'rss',
    region: 'us',
    weight: 0.95,
    enabled: true,
  },
  {
    id: 'cisa-news',
    name: 'CISA news',
    url: 'https://www.cisa.gov/news.xml',
    type: 'rss',
    region: 'us',
    weight: 0.95,
    enabled: true,
  },
  {
    id: 'uk-ncsc',
    name: 'UK NCSC news',
    url: 'https://www.ncsc.gov.uk/api/1/services/v1/news-rss-feed.xml',
    type: 'rss',
    region: 'europe',
    weight: 0.9,
    enabled: true,
  },
  {
    id: 'europol',
    name: 'Europol news',
    url: 'https://www.europol.europa.eu/cms/api/rss/news',
    type: 'rss',
    region: 'europe',
    weight: 0.9,
    enabled: true,
  },
  {
    id: 'which-uk',
    name: 'Which? news',
    url: 'https://www.which.co.uk/news/feed',
    type: 'rss',
    region: 'europe',
    weight: 0.7,
    enabled: true,
  },
);

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

mkdirSync(resolve('data'), { recursive: true });
writeFileSync(resolve('data/sources.json'), `${JSON.stringify({ sources }, null, 2)}\n`);

console.log(`Wrote ${sources.length} sources to data/sources.json`);