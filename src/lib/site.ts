export const SITE = {
  name: 'AI Threat Files',
  shortName: 'ATF',
  tagline: 'Real AI attacks. Plain English.',
  url: 'https://aithreatfiles.com',
  email: 'hello@aithreatfiles.com',
  locale: 'en-US',
  description:
    'A daily file of cyberattacks and scams that use AI, explained in plain English for everyday life.',
  disclaimer:
    "AI Threat Files summarises public reports in plain English and links to the original sources. We don't prevent attacks or sell security products.",
  aiDisclosure:
    'Summarised with AI from the sources listed. Checked automatically for accuracy; report a mistake.',
} as const;

export const NAV = [
  { href: '/incidents/', label: 'Incidents' },
  { href: '/life/', label: 'Life areas' },
  { href: '/guides/', label: 'Guides' },
  { href: '/data/', label: 'Data' },
  { href: '/free/', label: 'Free' },
] as const;

export function pageTitle(title: string): string {
  if (title === SITE.name) return SITE.name;
  const full = `${title} | ${SITE.name}`;
  return full.length <= 60 ? full : title.slice(0, 60);
}

export function canonicalUrl(pathname: string): string {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return new URL(path, SITE.url).toString();
}

export function substackUrl(): string {
  return (import.meta.env.SUBSTACK_URL || import.meta.env.PUBLIC_SUBSTACK_URL || '').replace(/\/$/, '');
}
