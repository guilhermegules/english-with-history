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
  EXERCISES: 'qrr_exercise_answers',
} as const;

function getStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function safeGetItem(key: string): string | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(key, value);
  } catch {
    // Gracefully degrade when storage is unavailable or quota is exceeded
  }
}

export function getTheme(): ThemeMode {
  const stored = safeGetItem(STORAGE_KEYS.THEME);
  if (stored === 'paper' || stored === 'sepia' || stored === 'dark') {
    return stored;
  }
  return 'paper';
}

export function setTheme(theme: ThemeMode): void {
  safeSetItem(STORAGE_KEYS.THEME, theme);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

export function getSavedWords(): SavedWord[] {
  try {
    const raw = safeGetItem(STORAGE_KEYS.SAVED_VOCAB);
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

  safeSetItem(STORAGE_KEYS.SAVED_VOCAB, JSON.stringify(next));
  return { saved: !exists, list: next };
}

export function removeSavedWord(country: RegionTag, term: string): SavedWord[] {
  const current = getSavedWords();
  const key = makeWordKey(country, term);
  const next = current.filter((w) => makeWordKey(w.country, w.term) !== key);
  safeSetItem(STORAGE_KEYS.SAVED_VOCAB, JSON.stringify(next));
  return next;
}

export function getReadStories(): string[] {
  try {
    const raw = safeGetItem(STORAGE_KEYS.READ_STORIES);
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
  safeSetItem(STORAGE_KEYS.READ_STORIES, JSON.stringify(next));
  return !exists;
}

export function saveStoryProgress(storyId: string, segmentIndex: number): void {
  try {
    const raw = safeGetItem(STORAGE_KEYS.PROGRESS);
    const map: Record<string, number> = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    map[storyId] = segmentIndex;
    safeSetItem(STORAGE_KEYS.PROGRESS, JSON.stringify(map));
  } catch {
    // Ignore parse/storage errors
  }
}

export function getStoryProgress(storyId: string): number {
  try {
    const raw = safeGetItem(STORAGE_KEYS.PROGRESS);
    if (!raw) return 0;
    const map = JSON.parse(raw) as Record<string, number>;
    return typeof map[storyId] === 'number' ? map[storyId] : 0;
  } catch {
    return 0;
  }
}

export type ExerciseAnswerValue = number | string;

export function getExerciseAnswers(): Record<string, ExerciseAnswerValue> {
  try {
    const raw = safeGetItem(STORAGE_KEYS.EXERCISES);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, ExerciseAnswerValue>;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveExerciseAnswer(
  exerciseId: string,
  answer: ExerciseAnswerValue,
): Record<string, ExerciseAnswerValue> {
  const current = getExerciseAnswers();
  const next = { ...current, [exerciseId]: answer };
  safeSetItem(STORAGE_KEYS.EXERCISES, JSON.stringify(next));
  return next;
}

export function resetExerciseAnswers(exerciseIds: string[]): Record<string, ExerciseAnswerValue> {
  const current = getExerciseAnswers();
  const next: Record<string, ExerciseAnswerValue> = {};
  const removeSet = new Set(exerciseIds);
  for (const [key, val] of Object.entries(current)) {
    if (!removeSet.has(key)) {
      next[key] = val;
    }
  }
  safeSetItem(STORAGE_KEYS.EXERCISES, JSON.stringify(next));
  return next;
}
