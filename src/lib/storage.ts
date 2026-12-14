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
  country: RegionTag;
  savedAt: string;
}

export const STORAGE_KEYS = {
  THEME: 'qrr_theme',
  SAVED_VOCAB: 'qrr_saved_vocab',
  READ_STORIES: 'qrr_read_stories',
  PROGRESS: 'qrr_story_progress',
} as const;

function getStorage(): Storage | null {
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function getTheme(): ThemeMode {
  const storage = getStorage();
  if (!storage) return 'paper';
  const stored = storage.getItem(STORAGE_KEYS.THEME);
  if (stored === 'paper' || stored === 'sepia' || stored === 'dark') {
    return stored;
  }
  return 'paper';
}

export function setTheme(theme: ThemeMode): void {
  const storage = getStorage();
  if (storage) {
    storage.setItem(STORAGE_KEYS.THEME, theme);
  }
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

export function getSavedWords(): SavedWord[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.SAVED_VOCAB);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedWord[]) : [];
  } catch {
    return [];
  }
}

export function makeWordKey(country: RegionTag, term: string): string {
  return `${country}:${term.trim().toLowerCase()}`;
}

export function toggleSavedWord(
  word: Omit<SavedWord, 'savedAt'>,
): { saved: boolean; list: SavedWord[] } {
  const current = getSavedWords();
  const key = makeWordKey(word.country, word.term);
  const exists = current.some((w) => makeWordKey(w.country, w.term) === key);

  const next: SavedWord[] = exists
    ? current.filter((w) => makeWordKey(w.country, w.term) !== key)
    : [{ ...word, savedAt: new Date().toISOString() }, ...current];

  const storage = getStorage();
  if (storage) {
    storage.setItem(STORAGE_KEYS.SAVED_VOCAB, JSON.stringify(next));
  }
  return { saved: !exists, list: next };
}

export function removeSavedWord(country: RegionTag, term: string): SavedWord[] {
  const current = getSavedWords();
  const key = makeWordKey(country, term);
  const next = current.filter((w) => makeWordKey(w.country, w.term) !== key);
  const storage = getStorage();
  if (storage) {
    storage.setItem(STORAGE_KEYS.SAVED_VOCAB, JSON.stringify(next));
  }
  return next;
}

export function getReadStories(): string[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.READ_STORIES);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function toggleStoryRead(storyId: string): boolean {
  const current = getReadStories();
  const exists = current.includes(storyId);
  const next = exists ? current.filter((id) => id !== storyId) : [...current, storyId];
  const storage = getStorage();
  if (storage) {
    storage.setItem(STORAGE_KEYS.READ_STORIES, JSON.stringify(next));
  }
  return !exists;
}

export function saveStoryProgress(storyId: string, segmentIndex: number): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const raw = storage.getItem(STORAGE_KEYS.PROGRESS);
    const map: Record<string, number> = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    map[storyId] = segmentIndex;
    storage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoryProgress(storyId: string): number {
  const storage = getStorage();
  if (!storage) return 0;
  try {
    const raw = storage.getItem(STORAGE_KEYS.PROGRESS);
    if (!raw) return 0;
    const map = JSON.parse(raw) as Record<string, number>;
    return typeof map[storyId] === 'number' ? map[storyId] : 0;
  } catch {
    return 0;
  }
}
