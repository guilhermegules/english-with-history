import { describe, expect, it } from 'vitest';
import {
  filterStories,
  getNextRecommendedStory,
  parseStorySlug,
  type StorySummary,
} from '../src/lib/storyUtils';

const MOCK_STORIES: StorySummary[] = [
  {
    id: 'uk/bletchley-park-enigma',
    countryDir: 'uk',
    slug: 'bletchley-park-enigma',
    title: 'Bletchley Park and the Enigma Code',
    subtitle: 'Breaking the cipher.',
    country: 'UK',
    tier: 'tier-2',
    cefr: 'B2',
    era: '1939–1945',
    readingTime: 6,
    accent: 'en-GB',
    coverImage: '/images/stories/bletchley-park-enigma.jpg',
    svgIllustration: '<svg></svg>',
  },
  {
    id: 'ca/maple-leaf-and-beaver',
    countryDir: 'ca',
    slug: 'maple-leaf-and-beaver',
    title: 'The Story of the Maple Leaf and the Beaver',
    subtitle: 'National emblems.',
    country: 'CA',
    tier: 'tier-1',
    cefr: 'A2',
    era: '17th–20th Century',
    readingTime: 4,
    accent: 'en-CA',
    coverImage: '/images/stories/maple-leaf-and-beaver.jpg',
    svgIllustration: '<svg></svg>',
  },
  {
    id: 'us/paul-reveres-midnight-ride',
    countryDir: 'us',
    slug: 'paul-reveres-midnight-ride',
    title: "Paul Revere's Midnight Ride",
    subtitle: 'April 1775.',
    country: 'US',
    tier: 'tier-1',
    cefr: 'A2',
    era: '1775',
    readingTime: 4,
    accent: 'en-US',
    coverImage: '/images/stories/paul-reveres-midnight-ride.jpg',
    svgIllustration: '<svg></svg>',
  },
];

describe('storyUtils.ts', () => {
  it('parses country directory and slug from content collection ids', () => {
    expect(parseStorySlug('ca/maple-leaf-and-beaver.mdx')).toEqual({
      countryDir: 'ca',
      slug: 'maple-leaf-and-beaver',
    });
  });

  it('filters stories by country and tier deterministically', () => {
    const tier1 = filterStories(MOCK_STORIES, 'ALL', 'tier-1');
    expect(tier1.map((s) => s.id)).toEqual([
      'ca/maple-leaf-and-beaver',
      'us/paul-reveres-midnight-ride',
    ]);

    const ukOnly = filterStories(MOCK_STORIES, 'UK', 'ALL');
    expect(ukOnly.map((s) => s.id)).toEqual(['uk/bletchley-park-enigma']);

    const tier3Empty = filterStories(MOCK_STORIES, 'ALL', 'tier-3');
    expect(tier3Empty).toEqual([]);
  });

  it('recommends the next story in deterministic progression and wraps at the end', () => {
    const next1 = getNextRecommendedStory(MOCK_STORIES, 'ca/maple-leaf-and-beaver');
    expect(next1?.id).toBe('us/paul-reveres-midnight-ride');

    const next2 = getNextRecommendedStory(MOCK_STORIES, 'us/paul-reveres-midnight-ride');
    expect(next2?.id).toBe('uk/bletchley-park-enigma');

    const wrapped = getNextRecommendedStory(MOCK_STORIES, 'uk/bletchley-park-enigma');
    expect(wrapped?.id).toBe('ca/maple-leaf-and-beaver');
  });
});
