export type ThemeMode = 'paper' | 'sepia' | 'dark';
export type CountryCode = 'CA' | 'US' | 'UK';
export type RegionTag = 'CA' | 'US' | 'UK' | 'ALL';

export interface SavedWord {
  term: string;
  ipa: string;
  region: RegionTag;
  pos: string;
  pt: string;
  definition: string;
  storySlug: string;
  storyTitle: string;
  country: CountryCode;
  savedAt: string;
}

const KEYS = {
  THEME: 'qrr_theme',
  SAVED_VOCAB: 'qrr_saved_vocab',
  READ_STORIES: 'qrr_read_stories',
  PROGRESS: 'qrr_story_progress',
} as const;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getTheme(): ThemeMode {
  if (!isBrowser()) return 'paper';
  const stored = window.localStorage.getItem(KEYS.THEME);
  if (stored === 'paper' || stored === 'sepia' || stored === 'dark') {
    return stored;
  }
  return 'paper';
}

export function setTheme(theme: ThemeMode): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(KEYS.THEME, theme);
  document.documentElement.setAttribute('data-theme', theme);
}

export function getSavedWords(): SavedWord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.SAVED_VOCAB);
    return raw ? (JSON.parse(raw) as SavedWord[]) : [];
  } catch {
    return [];
  }
}

export function toggleSavedWord(word: Omit<SavedWord, 'savedAt'>): { saved: boolean; list: SavedWord[] } {
  const current = getSavedWords();
  const key = `${word.country}:${word.term.toLowerCase()}`;
  const exists = current.some((w) => `${w.country}:${w.term.toLowerCase()}` === key);

  let next: SavedWord[];
  if (exists) {
    next = current.filter((w) => `${w.country}:${w.term.toLowerCase()}` !== key);
  } else {
    next = [{ ...word, savedAt: new Date().toISOString() }, ...current];
  }

  if (isBrowser()) {
    window.localStorage.setItem(KEYS.SAVED_VOCAB, JSON.stringify(next));
  }
  return { saved: !exists, list: next };
}

export function getReadStories(): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.READ_STORIES);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function toggleStoryRead(storyId: string): boolean {
  const current = getReadStories();
  const exists = current.includes(storyId);
  const next = exists ? current.filter((id) => id !== storyId) : [...current, storyId];
  if (isBrowser()) {
    window.localStorage.setItem(KEYS.READ_STORIES, JSON.stringify(next));
  }
  return !exists;
}

export function saveStoryProgress(storyId: string, segmentIndex: number): void {
  if (!isBrowser()) return;
  try {
    const raw = window.localStorage.getItem(KEYS.PROGRESS);
    const map: Record<string, number> = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    map[storyId] = segmentIndex;
    window.localStorage.setItem(KEYS.PROGRESS, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}
