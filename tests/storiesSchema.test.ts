import fs from 'node:fs';
import path from 'node:path';
import { load as parseYaml } from 'js-yaml';
import { describe, expect, it } from 'vitest';

interface Segment {
  id: string;
  start: number;
  end: number;
  en: string;
  pt: string;
}

interface VocabularyItem {
  term: string;
  ipa: string;
  region: 'CA' | 'US' | 'UK' | 'ALL';
  pos: string;
  pt: string;
  definition: string;
}

interface QuizItem {
  question: string;
  questionPt: string;
  answer: string;
  answerPt: string;
}

interface ReferenceItem {
  title: string;
  source: string;
  url: string;
  kind: 'historical' | 'grammar' | 'dictionary';
  notePt: string;
  noteEn: string;
}

interface StoryFrontmatter {
  title: string;
  subtitle: string;
  country: 'CA' | 'US' | 'UK';
  tier: 'tier-1' | 'tier-2' | 'tier-3';
  cefr: 'A2' | 'B1' | 'B2' | 'C1';
  era: string;
  readingTime: number;
  accent: 'en-CA' | 'en-US' | 'en-GB';
  audioUrl: string;
  timestampsUrl: string;
  coverImage: string;
  svgIllustration: string;
  segments: Segment[];
  vocabulary: VocabularyItem[];
  quiz: QuizItem[];
  references: ReferenceItem[];
}

interface ParsedStory {
  relativePath: string;
  data: StoryFrontmatter;
}

const STORIES_DIR = path.resolve(process.cwd(), 'src/content/stories');

function collectMdxFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMdxFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.mdx')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function parseFrontmatter(filePath: string): StoryFrontmatter {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    throw new Error(`Missing YAML frontmatter in ${filePath}`);
  }
  return parseYaml(match[1]) as StoryFrontmatter;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const stories: ParsedStory[] = collectMdxFiles(STORIES_DIR).map((filePath) => ({
  relativePath: path.relative(STORIES_DIR, filePath).replace(/\\/g, '/'),
  data: parseFrontmatter(filePath),
}));

describe('Quiet Reading Room seed stories schema & editorial invariants', () => {
  it('contains exactly 6 stories: 2 CA, 2 US, 2 UK and 3 tier-1, 3 tier-2', () => {
    expect(stories).toHaveLength(6);

    const countryCounts = stories.reduce<Record<string, number>>((acc, story) => {
      acc[story.data.country] = (acc[story.data.country] ?? 0) + 1;
      return acc;
    }, {});
    expect(countryCounts).toEqual({ CA: 2, US: 2, UK: 2 });

    const tierCounts = stories.reduce<Record<string, number>>((acc, story) => {
      acc[story.data.tier] = (acc[story.data.tier] ?? 0) + 1;
      return acc;
    }, {});
    expect(tierCounts).toEqual({ 'tier-1': 3, 'tier-2': 3 });
  });

  describe.each(stories)('$relativePath', ({ data }) => {
    it('has all required top-level frontmatter fields with valid values', () => {
      expect(typeof data.title).toBe('string');
      expect(data.title.trim().length).toBeGreaterThan(0);

      expect(typeof data.subtitle).toBe('string');
      expect(data.subtitle.trim().length).toBeGreaterThan(0);

      expect(['CA', 'US', 'UK']).toContain(data.country);
      expect(['tier-1', 'tier-2', 'tier-3']).toContain(data.tier);
      expect(['A2', 'B1', 'B2', 'C1']).toContain(data.cefr);

      expect(typeof data.era).toBe('string');
      expect(data.era.trim().length).toBeGreaterThan(0);

      expect(Number.isInteger(data.readingTime)).toBe(true);
      expect(data.readingTime).toBeGreaterThan(0);

      const expectedAccentByCountry: Record<StoryFrontmatter['country'], StoryFrontmatter['accent']> = {
        CA: 'en-CA',
        US: 'en-US',
        UK: 'en-GB',
      };
      expect(data.accent).toBe(expectedAccentByCountry[data.country]);

      expect(data.audioUrl).toMatch(/^\/audio\/(ca|us|uk)\/[a-z0-9-]+\.mp3$/);
      expect(data.timestampsUrl).toMatch(/^\/audio\/(ca|us|uk)\/[a-z0-9-]+\.json$/);
    });

    it('has valid inline monochrome SVG illustration using currentColor', () => {
      expect(typeof data.svgIllustration).toBe('string');
      expect(data.svgIllustration).toContain('<svg');
      expect(data.svgIllustration).toContain('</svg>');
      expect(data.svgIllustration).toContain('currentColor');
      expect(data.svgIllustration).not.toMatch(/[\r\n]/);
    });

    it('has a custom watercolor coverImage asset on disk', () => {
      expect(typeof data.coverImage).toBe('string');
      expect(data.coverImage.startsWith('/images/stories/')).toBe(true);
      const diskPath = path.join(process.cwd(), 'public', data.coverImage.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing coverImage asset: ${diskPath}`).toBe(true);
    });

    it('has non-empty bilingual segments with strictly monotonic timestamps', () => {
      expect(Array.isArray(data.segments)).toBe(true);
      expect(data.segments.length).toBeGreaterThanOrEqual(9);

      let prevEnd = 0;
      const seenIds = new Set<string>();
      for (const seg of data.segments) {
        expect(typeof seg.id).toBe('string');
        expect(seg.id.trim().length).toBeGreaterThan(0);
        expect(seenIds.has(seg.id)).toBe(false);
        seenIds.add(seg.id);

        expect(typeof seg.start).toBe('number');
        expect(typeof seg.end).toBe('number');
        expect(seg.start).toBeGreaterThanOrEqual(0);
        expect(seg.end).toBeGreaterThan(seg.start);
        expect(seg.start).toBeGreaterThanOrEqual(prevEnd);
        prevEnd = seg.end;

        expect(typeof seg.en).toBe('string');
        expect(seg.en.trim().length).toBeGreaterThan(0);
        expect(typeof seg.pt).toBe('string');
        expect(seg.pt.trim().length).toBeGreaterThan(0);
      }
    });

    it('has valid vocabulary entries whose terms appear verbatim in the English segments', () => {
      expect(Array.isArray(data.vocabulary)).toBe(true);
      expect(data.vocabulary.length).toBeGreaterThanOrEqual(6);

      const fullEnglishText = data.segments.map((s) => s.en).join(' ');

      for (const item of data.vocabulary) {
        expect(item.term.trim().length).toBeGreaterThan(0);
        expect(item.ipa.trim().length).toBeGreaterThan(0);
        expect(['CA', 'US', 'UK', 'ALL']).toContain(item.region);
        expect(item.pos.trim().length).toBeGreaterThan(0);
        expect(item.pt.trim().length).toBeGreaterThan(0);
        expect(item.definition.trim().length).toBeGreaterThan(0);

        const pattern = new RegExp(`\\b${escapeRegExp(item.term)}\\b`, 'i');
        expect(
          pattern.test(fullEnglishText),
          `Vocabulary term "${item.term}" must appear verbatim in English segments`,
        ).toBe(true);
      }
    });

    it('has exactly 3 bilingual quiz items', () => {
      expect(Array.isArray(data.quiz)).toBe(true);
      expect(data.quiz).toHaveLength(3);

      for (const q of data.quiz) {
        expect(q.question.trim().length).toBeGreaterThan(0);
        expect(q.questionPt.trim().length).toBeGreaterThan(0);
        expect(q.answer.trim().length).toBeGreaterThan(0);
        expect(q.answerPt.trim().length).toBeGreaterThan(0);
      }
    });

    it('has at least 2 valid https references covering historical and grammar/dictionary kinds', () => {
      expect(Array.isArray(data.references)).toBe(true);
      expect(data.references.length).toBeGreaterThanOrEqual(2);

      const kinds = new Set<string>();
      for (const ref of data.references) {
        expect(ref.title.trim().length).toBeGreaterThan(0);
        expect(ref.source.trim().length).toBeGreaterThan(0);
        expect(() => new URL(ref.url)).not.toThrow();
        expect(ref.url.startsWith('https://')).toBe(true);
        expect(['historical', 'grammar', 'dictionary']).toContain(ref.kind);
        expect(ref.notePt.trim().length).toBeGreaterThan(0);
        expect(ref.noteEn.trim().length).toBeGreaterThan(0);
        kinds.add(ref.kind);
      }

      expect(kinds.has('historical')).toBe(true);
      expect(kinds.has('grammar') || kinds.has('dictionary')).toBe(true);
    });
  });
});
