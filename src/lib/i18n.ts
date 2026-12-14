export type Locale = 'pt-br' | 'en';

export interface NavLabels {
  brand: string;
  home: string;
  foundations: string;
  stories: string;
  exercises: string;
  vocabulary: string;
  switchLocale: string;
  footerNote: string;
}

export const NAV_LABELS: Record<Locale, NavLabels> = {
  'pt-br': {
    brand: 'Inglês com História',
    home: 'Início',
    foundations: 'Fundamentos',
    stories: 'Histórias',
    exercises: 'Exercícios',
    vocabulary: 'Vocabulário',
    switchLocale: 'EN',
    footerNote: 'Inglês com História — Inglês histórico do Canadá, EUA e Reino Unido.',
  },
  en: {
    brand: 'Inglês com História',
    home: 'Home',
    foundations: 'Foundations',
    stories: 'Stories',
    exercises: 'Exercises',
    vocabulary: 'Vocabulary',
    switchLocale: 'PT-BR',
    footerNote: 'Inglês com História — Graded historical English from Canada, the USA, and the UK.',
  },
};

export function getVocabularyPath(locale: Locale): string {
  return locale === 'pt-br' ? '/pt-br/vocabulario' : '/en/vocabulary';
}

export function getExercisesPath(locale: Locale): string {
  return locale === 'pt-br' ? '/pt-br/exercicios' : '/en/exercises';
}

export function getFoundationsPath(locale: Locale): string {
  return `/${locale}/foundations`;
}

export function getStoryPath(locale: Locale, countryDir: string, slug: string): string {
  return `/${locale}/stories/${countryDir}/${slug}`;
}
