import { defineCollection, z } from 'astro:content';

const segmentSchema = z.object({
  id: z.string(),
  start: z.number().nonnegative(),
  end: z.number().positive(),
  en: z.string().min(1),
  pt: z.string().min(1),
});

const vocabularySchema = z.object({
  term: z.string().min(1),
  ipa: z.string().min(1),
  region: z.enum(['CA', 'US', 'UK', 'ALL']),
  pos: z.string().min(1),
  pt: z.string().min(1),
  definition: z.string().min(1),
});

const quizSchema = z.object({
  question: z.string().min(1),
  questionPt: z.string().min(1),
  answer: z.string().min(1),
  answerPt: z.string().min(1),
});

const referenceSchema = z.object({
  title: z.string().min(1),
  source: z.string().min(1),
  url: z.string().url(),
  kind: z.enum(['historical', 'grammar', 'dictionary']),
  notePt: z.string().min(1),
  noteEn: z.string().min(1),
});

const storiesCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    country: z.enum(['CA', 'US', 'UK']),
    tier: z.enum(['tier-1', 'tier-2', 'tier-3']),
    cefr: z.enum(['A2', 'B1', 'B2', 'C1']),
    era: z.string(),
    readingTime: z.number().int().positive(),
    accent: z.enum(['en-CA', 'en-US', 'en-GB']),
    audioUrl: z.string(),
    timestampsUrl: z.string(),
    coverImage: z.string().min(1),
    svgIllustration: z.string(),
    segments: z.array(segmentSchema).min(1),
    vocabulary: z.array(vocabularySchema).min(1),
    quiz: z.array(quizSchema).length(3),
    references: z.array(referenceSchema).min(1),
  }),
});

export const collections = {
  stories: storiesCollection,
};
