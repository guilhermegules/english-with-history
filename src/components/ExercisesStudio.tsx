import { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Volume2 } from 'lucide-react';
import {
  EXERCISE_ITEMS,
  EXERCISE_UNITS,
  type ExerciseCategory,
  type ExerciseUnitId,
} from '../data/exercises';
import {
  getExerciseAnswers,
  resetExerciseAnswers,
  saveExerciseAnswer,
} from '../lib/storage';
import type { Locale } from '../lib/i18n';

interface ExercisesStudioProps {
  locale: Locale;
}

const OPTION_LETTERS = ['A', 'B', 'C'] as const;

const CATEGORY_LABELS: Record<Locale, Record<'all' | ExerciseCategory, string>> = {
  'pt-br': {
    all: 'Todas',
    grammar: 'Gramática',
    vocabulary: 'Vocabulário',
    pronunciation: 'Pronúncia',
  },
  en: {
    all: 'All',
    grammar: 'Grammar',
    vocabulary: 'Vocabulary',
    pronunciation: 'Pronunciation',
  },
};

export default function ExercisesStudio({ locale }: ExercisesStudioProps) {
  const isPt = locale === 'pt-br';
  const [activeUnitId, setActiveUnitId] = useState<ExerciseUnitId>('unit-8');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExerciseCategory>('all');
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    setAnswers(getExerciseAnswers());
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const activeUnit = useMemo(
    () => EXERCISE_UNITS.find((u) => u.id === activeUnitId) ?? EXERCISE_UNITS[0],
    [activeUnitId],
  );

  const unitItems = useMemo(
    () => EXERCISE_ITEMS.filter((item) => item.unitId === activeUnitId),
    [activeUnitId],
  );

  const visibleItems = useMemo(
    () =>
      categoryFilter === 'all'
        ? unitItems
        : unitItems.filter((item) => item.category === categoryFilter),
    [unitItems, categoryFilter],
  );

  const unitStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const item of unitItems) {
      const picked = answers[item.id];
      if (typeof picked === 'number') {
        answered += 1;
        if (picked === item.correctIndex) correct += 1;
      }
    }
    return { answered, correct, total: unitItems.length };
  }, [unitItems, answers]);

  function handleSelect(exerciseId: string, optionIndex: number) {
    setAnswers(saveExerciseAnswer(exerciseId, optionIndex));
  }

  function handleResetUnit() {
    const ids = unitItems.map((i) => i.id);
    setAnswers(resetExerciseAnswers(ids));
  }

  function speakSample(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div>
      {/* Unit Selector */}
      <div
        className="grid gap-3 sm:grid-cols-3"
        role="tablist"
        aria-label={isPt ? 'Unidades B2' : 'B2 Units'}
      >
        {EXERCISE_UNITS.map((unit) => {
          const isSelected = unit.id === activeUnitId;
          const itemsForUnit = EXERCISE_ITEMS.filter((i) => i.unitId === unit.id);
          const doneCount = itemsForUnit.filter((i) => typeof answers[i.id] === 'number').length;

          return (
            <button
              key={unit.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveUnitId(unit.id);
                setCategoryFilter('all');
              }}
              className={`rounded-xl border p-4 text-left transition ${
                isSelected
                  ? 'border-paper-ink bg-paper-surface shadow-sm'
                  : 'border-paper-border bg-paper-bg hover:border-paper-ink/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-paper-muted">
                  {unit.badge}
                </span>
                <span className="text-[11px] tabular-nums text-paper-muted">
                  {doneCount}/{itemsForUnit.length}
                </span>
              </div>
              <p className="mt-1.5 font-serif text-base font-medium leading-snug text-paper-ink">
                {isPt ? unit.titlePt : unit.titleEn}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Unit Summary & Controls */}
      <div className="mt-6 rounded-xl border border-paper-border bg-paper-surface/50 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-paper-ink">
              {isPt ? activeUnit.titlePt : activeUnit.titleEn}
            </h2>
            <p className="mt-1.5 max-w-reading text-sm leading-relaxed text-paper-muted">
              {isPt ? activeUnit.summaryPt : activeUnit.summaryEn}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(isPt ? activeUnit.topicsPt : activeUnit.topicsEn).map((topic) => (
                <span
                  key={topic}
                  className="rounded border border-paper-border bg-paper-bg px-2 py-0.5 text-[11px] text-paper-muted"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <p className="text-xs text-paper-muted">
              {isPt
                ? `Respondidas: ${unitStats.answered}/${unitStats.total} · Acertos: ${unitStats.correct}`
                : `Reviewed: ${unitStats.answered}/${unitStats.total} · Correct: ${unitStats.correct}`}
            </p>
            {unitStats.answered > 0 && (
              <button
                type="button"
                onClick={handleResetUnit}
                className="inline-flex items-center gap-1.5 rounded-md border border-paper-border bg-paper-bg px-3 py-1.5 text-xs font-medium text-paper-muted transition hover:border-paper-ink/40 hover:text-paper-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {isPt ? 'Refazer unidade' : 'Reset unit'}
              </button>
            )}
          </div>
        </div>

        {/* Category Filter */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-paper-border pt-4">
          {(['all', 'grammar', 'vocabulary', 'pronunciation'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'border-paper-ink bg-paper-ink text-paper-bg'
                  : 'border-paper-border bg-paper-bg text-paper-muted hover:text-paper-ink'
              }`}
            >
              {CATEGORY_LABELS[locale][cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Exercise Cards */}
      <div className="mt-6 space-y-4">
        {visibleItems.map((item, idx) => {
          const picked = answers[item.id];
          const hasAnswered = typeof picked === 'number';
          const isCorrect = hasAnswered && picked === item.correctIndex;

          return (
            <article
              key={item.id}
              className="rounded-xl border border-paper-border bg-paper-bg p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-paper-muted">
                  <span className="font-semibold tabular-nums text-paper-ink">
                    {idx + 1}.
                  </span>
                  <span className="rounded border border-paper-border bg-paper-surface px-2 py-0.5 text-[11px] font-medium">
                    {CATEGORY_LABELS[locale][item.category]}
                  </span>
                  <span>{item.topic}</span>
                </div>

                {item.speakText && (
                  <button
                    type="button"
                    onClick={() => speakSample(item.speakText!)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-paper-border bg-paper-surface px-2.5 py-1 text-xs font-medium text-paper-ink transition hover:border-paper-ink/40"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {isPt ? 'Ouvir palavras' : 'Listen'}
                  </button>
                )}
              </div>

              <p className="mt-3 font-serif text-lg leading-relaxed text-paper-ink">
                {item.prompt}
              </p>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {item.options.map((opt, optIdx) => {
                  const isPicked = picked === optIdx;
                  const isRightOption = optIdx === item.correctIndex;

                  let style =
                    'border-paper-border bg-paper-surface/50 text-paper-ink hover:border-paper-ink/40';
                  if (hasAnswered) {
                    if (isRightOption) {
                      style =
                        'border-emerald-700/50 bg-emerald-700/10 text-emerald-900 dark:text-emerald-200 font-medium';
                    } else if (isPicked) {
                      style =
                        'border-amber-700/50 bg-amber-700/10 text-paper-ink';
                    } else {
                      style =
                        'border-paper-border/60 bg-paper-bg text-paper-muted opacity-70';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelect(item.id, optIdx)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-sm transition ${style}`}
                    >
                      <span>
                        <span className="mr-2 font-mono text-xs opacity-70">
                          {OPTION_LETTERS[optIdx]}.
                        </span>
                        {opt}
                      </span>
                      {hasAnswered && isRightOption && (
                        <Check className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                      )}
                    </button>
                  );
                })}
              </div>

              {hasAnswered && (
                <div className="mt-4 rounded-lg border border-paper-border bg-paper-surface/60 px-4 py-3 text-sm">
                  <p className="font-medium text-paper-ink">
                    {isCorrect
                      ? isPt
                        ? 'Correto.'
                        : 'Correct.'
                      : isPt
                        ? `Resposta recomendada: ${OPTION_LETTERS[item.correctIndex]} — ${item.options[item.correctIndex]}.`
                        : `Recommended answer: ${OPTION_LETTERS[item.correctIndex]} — ${item.options[item.correctIndex]}.`}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-paper-muted">
                    {isPt ? item.explanationPt : item.explanationEn}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
