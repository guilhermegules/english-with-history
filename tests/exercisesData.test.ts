import { describe, expect, it } from 'vitest';
import {
  EXERCISE_ITEMS,
  EXERCISE_UNITS,
  isFillBlankCorrect,
  type FillBlankExerciseItem,
} from '../src/data/exercises';

describe('exercises.ts full B2 notes dataset', () => {
  it('covers all 6 B2 modules (Units 6-10 + Pitch) and all 3 interactive formats', () => {
    expect(EXERCISE_UNITS.map((u) => u.id)).toEqual([
      'unit-6',
      'unit-7',
      'unit-8',
      'unit-9',
      'unit-10',
      'unit-pitch',
    ]);
    expect(EXERCISE_ITEMS.length).toBeGreaterThanOrEqual(85);

    const kinds = new Set(EXERCISE_ITEMS.map((i) => i.kind));
    expect(kinds.has('multiple-choice')).toBe(true);
    expect(kinds.has('fill-blank')).toBe(true);
    expect(kinds.has('error-spot')).toBe(true);

    for (const unit of EXERCISE_UNITS) {
      const unitItems = EXERCISE_ITEMS.filter((i) => i.unitId === unit.id);
      expect(unitItems.length).toBeGreaterThanOrEqual(8);
    }
  });

  it('validates every exercise item structure and bilingual explanations', () => {
    const ids = new Set<string>();
    for (const item of EXERCISE_ITEMS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(item.explanationPt.trim().length).toBeGreaterThan(5);
      expect(item.explanationEn.trim().length).toBeGreaterThan(5);

      if (item.kind === 'fill-blank') {
        expect(item.acceptedAnswers.length).toBeGreaterThanOrEqual(1);
        expect(item.displayAnswer.trim().length).toBeGreaterThan(0);
        expect(isFillBlankCorrect(item, item.displayAnswer)).toBe(true);
      } else {
        expect(item.options).toHaveLength(3);
        expect(new Set(item.options).size).toBe(3);
        expect([0, 1, 2]).toContain(item.correctIndex);
      }

      if (item.category === 'pronunciation') {
        expect(item.speakText && item.speakText.trim().length > 0).toBe(true);
      }
    }
  });

  it('matches fill-in-the-blank answers case-insensitively with whitespace normalization', () => {
    const sample = EXERCISE_ITEMS.find(
      (i): i is FillBlankExerciseItem => i.kind === 'fill-blank',
    );
    expect(sample).toBeDefined();
    expect(isFillBlankCorrect(sample!, `  ${sample!.displayAnswer.toUpperCase()}  `)).toBe(true);
    expect(isFillBlankCorrect(sample!, 'wrong-answer-xyz')).toBe(false);
  });
});
