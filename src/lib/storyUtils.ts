import type { CountryCode } from './storage';

export type TierCode = 'tier-1' | 'tier-2' | 'tier-3';

export interface StorySummary {
  id: string;
  countryDir: string;
  slug: string;
  title: string;
  subtitle: string;
  country: CountryCode;
  tier: TierCode;
  cefr: 'A2' | 'B1' | 'B2' | 'C1';
  era: string;
  readingTime: number;
  accent: 'en-CA' | 'en-US' | 'en-GB';
  coverImage: string;
  svgIllustration: string;
}

const TIER_ORDER: Record<TierCode, number> = {
  'tier-1': 1,
  'tier-2': 2,
  'tier-3': 3,
};

const COUNTRY_ORDER: Record<CountryCode, number> = {
  CA: 1,
  US: 2,
  UK: 3,
};

export function parseStorySlug(rawSlug: string): { countryDir: string; slug: string } {
  const cleaned = rawSlug.replace(/\.mdx?$/i, '');
  const parts = cleaned.split('/');
  if (parts.length >= 2) {
    return { countryDir: parts[0], slug: parts.slice(1).join('/') };
  }
  return { countryDir: 'ca', slug: cleaned };
}

export function sortStoriesDeterministically(stories: StorySummary[]): StorySummary[] {
  return [...stories].sort((a, b) => {
    const tierDiff = TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
    if (tierDiff !== 0) return tierDiff;
    const countryDiff = COUNTRY_ORDER[a.country] - COUNTRY_ORDER[b.country];
    if (countryDiff !== 0) return countryDiff;
    return a.slug.localeCompare(b.slug);
  });
}

export function filterStories(
  stories: StorySummary[],
  country: 'ALL' | CountryCode,
  tier: 'ALL' | TierCode,
): StorySummary[] {
  return sortStoriesDeterministically(stories).filter((story) => {
    const matchCountry = country === 'ALL' || story.country === country;
    const matchTier = tier === 'ALL' || story.tier === tier;
    return matchCountry && matchTier;
  });
}

export function getNextRecommendedStory(
  stories: StorySummary[],
  currentId: string,
): StorySummary | null {
  const ordered = sortStoriesDeterministically(stories);
  if (ordered.length === 0) return null;
  if (ordered.length === 1) return ordered[0].id === currentId ? null : ordered[0];
  const idx = ordered.findIndex((s) => s.id === currentId);
  if (idx === -1) return ordered[0];
  return ordered[(idx + 1) % ordered.length];
}
