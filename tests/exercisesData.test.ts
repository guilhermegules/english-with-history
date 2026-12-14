import { describe, expect, it } from 'vitest';
import { EXERCISE_ITEMS, EXERCISE_UNITS } from '../src/data/exercises';

describe('exercises.ts B2 test-prep dataset', () => {
  it('defines Units 8, 9, and 10 with 18 questions each (54 total)', () => {
    expect(EXERCISE_UNITS.map((u) => u.id)).toEqual(['unit-8', 'unit-9', 'unit-10']);
    expect(EXERCISE_ITEMS).toHaveLength(54);

    for (const unit of EXERCISE_UNITS) {
      const unitItems = EXERCISE_ITEMS.filter((i) => i.unitId === unit.id);
      expect(unitItems).toHaveLength(18);
      expect(unitItems.filter((i) => i.category === 'grammar')).toHaveLength(8);
      expect(unitItems.filter((i) => i.category === 'vocabulary')).toHaveLength(6);
      expect(unitItems.filter((i) => i.category === 'pronunciation')).toHaveLength(4);
    }
  });

  it('ensures every exercise has unique id, 3 distinct options, valid answer, and bilingual explanations', () => {
    const ids = new Set<string>();
    for (const item of EXERCISE_ITEMS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);

      expect(item.options).toHaveLength(3);
      expect(new Set(item.options).size).toBe(3);
      expect([0, 1, 2]).toContain(item.correctIndex);
      expect(item.explanationPt.trim().length).toBeGreaterThan(5);
      expect(item.explanationEn.trim().length).toBeGreaterThan(5);

      if (item.category === 'pronunciation') {
        expect(item.speakText && item.speakText.trim().length > 0).toBe(true);
      }
    }
  });
});
