import { beforeEach, describe, expect, it } from 'vitest';
import {
  getReadStories,
  getSavedWords,
  getStoryProgress,
  getTheme,
  removeSavedWord,
  saveStoryProgress,
  setTheme,
  STORAGE_KEYS,
  toggleSavedWord,
  toggleStoryRead,
} from '../src/lib/storage';

function createMockStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('storage.ts', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMockStorage(),
      configurable: true,
    });
  });

  it('defaults theme to paper and persists sepia/dark changes', () => {
    expect(getTheme()).toBe('paper');
    setTheme('sepia');
    expect(getTheme()).toBe('sepia');
    setTheme('dark');
    expect(getTheme()).toBe('dark');
  });

  it('toggles saved vocabulary words and removes them cleanly', () => {
    const sample = {
      term: 'pelts',
      ipa: '/pelts/',
      region: 'CA' as const,
      pos: 'noun',
      pt: 'peles',
      definition: 'Untreated animal skins with fur.',
      storySlug: 'maple-leaf-and-beaver',
      storyTitle: 'The Story of the Maple Leaf and the Beaver',
      country: 'CA' as const,
    };

    const added = toggleSavedWord(sample);
    expect(added.saved).toBe(true);
    expect(getSavedWords()).toHaveLength(1);

    const removed = toggleSavedWord(sample);
    expect(removed.saved).toBe(false);
    expect(getSavedWords()).toHaveLength(0);

    toggleSavedWord(sample);
    const afterRemove = removeSavedWord('CA', 'PELTS');
    expect(afterRemove).toHaveLength(0);
  });

  it('recovers gracefully from corrupt JSON in localStorage', () => {
    globalThis.localStorage.setItem(STORAGE_KEYS.SAVED_VOCAB, '{bad-json');
    globalThis.localStorage.setItem(STORAGE_KEYS.READ_STORIES, 'not-an-array');

    expect(getSavedWords()).toEqual([]);
    expect(getReadStories()).toEqual([]);
  });

  it('tracks read stories and segment reading progress', () => {
    expect(toggleStoryRead('ca/maple-leaf-and-beaver')).toBe(true);
    expect(getReadStories()).toContain('ca/maple-leaf-and-beaver');

    expect(toggleStoryRead('ca/maple-leaf-and-beaver')).toBe(false);
    expect(getReadStories()).not.toContain('ca/maple-leaf-and-beaver');

    saveStoryProgress('ca/maple-leaf-and-beaver', 4);
    expect(getStoryProgress('ca/maple-leaf-and-beaver')).toBe(4);
  });

  it('degrades gracefully when localStorage throws SecurityError or QuotaExceededError', () => {
    const throwingStorage: Storage = {
      length: 0,
      clear() {
        throw new Error('SecurityError');
      },
      getItem() {
        throw new Error('SecurityError');
      },
      key() {
        return null;
      },
      removeItem() {
        throw new Error('SecurityError');
      },
      setItem() {
        throw new Error('QuotaExceededError');
      },
    };

    Object.defineProperty(globalThis, 'localStorage', {
      value: throwingStorage,
      configurable: true,
    });

    expect(getTheme()).toBe('paper');
    expect(() => setTheme('dark')).not.toThrow();
    expect(getSavedWords()).toEqual([]);
    expect(() => toggleStoryRead('ca/maple-leaf-and-beaver')).not.toThrow();
    expect(() => removeSavedWord('CA', 'pelts')).not.toThrow();
  });
});
