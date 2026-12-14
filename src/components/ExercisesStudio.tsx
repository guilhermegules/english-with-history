import { useEffect, useMemo, useState } from 'react';
import { Check, Eye, RotateCcw, Volume2 } from 'lucide-react';
import {
  EXERCISE_ITEMS,
  EXERCISE_UNITS,
  isFillBlankCorrect,
  type ExerciseCategory,
  type ExerciseItem,
  type ExerciseKind,
  type ExerciseUnitId,
} from '../data/exercises';
import {
  getExerciseAnswers,
  resetExerciseAnswers,
  saveExerciseAnswer,
  type ExerciseAnswerValue,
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
    communication: 'Comunicação & Pitch',
  },
  en: {
    all: 'All',
    grammar: 'Grammar',
    vocabulary: 'Vocabulary',
    pronunciation: 'Pronunciation',
    communication: 'Communication & Pitch',
  },
};

const KIND_LABELS: Record<Locale, Record<'all' | ExerciseKind, string>> = {
  'pt-br': {
    all: 'Todos os formatos',
    'multiple-choice': 'Múltipla escolha',
    'fill-blank': 'Preencher lacuna',
    'error-spot': 'Encontre o erro',
  },
  en: {
    all: 'All formats',
    'multiple-choice': 'Multiple choice',
    'fill-blank': 'Fill in the blank',
    'error-spot': 'Spot the error',
  },
};

function isItemAnswered(item: ExerciseItem, answer: ExerciseAnswerValue | undefined): boolean {
  if (item.kind === 'fill-blank') {
    return typeof answer === 'string' && answer.trim().length > 0;
  }
  return typeof answer === 'number';
}

function isItemCorrect(item: ExerciseItem, answer: ExerciseAnswerValue | undefined): boolean {
  if (item.kind === 'fill-blank') {
    return typeof answer === 'string' && isFillBlankCorrect(item, answer);
  }
  return typeof answer === 'number' && answer === item.correctIndex;
}

export default function ExercisesStudio({ locale }: ExercisesStudioProps) {
  const isPt = locale === 'pt-br';
  const [activeUnitId, setActiveUnitId] = useState<ExerciseUnitId>('unit-6');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExerciseCategory>('all');
  const [kindFilter, setKindFilter] = useState<'all' | ExerciseKind>('all');
  const [answers, setAnswers] = useState<Record<string, ExerciseAnswerValue>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const stored = getExerciseAnswers();
    setAnswers(stored);
    const initialDrafts: Record<string, string> = {};
    for (const [k, v] of Object.entries(stored)) {
      if (typeof v === 'string') initialDrafts[k] = v;
    }
    setDrafts(initialDrafts);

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

  const availableCategories = useMemo(() => {
    const present = new Set(unitItems.map((i) => i.category));
    return (['grammar', 'vocabulary', 'pronunciation', 'communication'] as const).filter((c) =>
      present.has(c),
    );
  }, [unitItems]);

  const availableKinds = useMemo(() => {
    const present = new Set(unitItems.map((i) => i.kind));
    return (['multiple-choice', 'fill-blank', 'error-spot'] as const).filter((k) =>
      present.has(k),
    );
  }, [unitItems]);

  const visibleItems = useMemo(
    () =>
      unitItems.filter((item) => {
        const matchCat = categoryFilter === 'all' || item.category === categoryFilter;
        const matchKind = kindFilter === 'all' || item.kind === kindFilter;
        return matchCat && matchKind;
      }),
    [unitItems, categoryFilter, kindFilter],
  );

  const unitStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const item of unitItems) {
      const val = answers[item.id];
      if (isItemAnswered(item, val)) {
        answered += 1;
        if (isItemCorrect(item, val)) correct += 1;
      }
    }
    return { answered, correct, total: unitItems.length };
  }, [unitItems, answers]);

  function handleSelectOption(exerciseId: string, optionIndex: number) {
    setAnswers(saveExerciseAnswer(exerciseId, optionIndex));
  }

  function handleCheckFillBlank(exerciseId: string) {
    const raw = (drafts[exerciseId] ?? '').trim();
    if (!raw) return;
    setAnswers(saveExerciseAnswer(exerciseId, raw));
  }

  function handleRevealFillBlank(exerciseId: string, displayAnswer: string) {
    setDrafts((prev) => ({ ...prev, [exerciseId]: displayAnswer }));
    setAnswers(saveExerciseAnswer(exerciseId, displayAnswer));
  }

  function handleResetUnit() {
    const ids = unitItems.map((i) => i.id);
    setAnswers(resetExerciseAnswers(ids));
    setDrafts((prev) => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return next;
    });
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
      {/* Unit Selector Grid (6 B2 Units) */}
      <div
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        role="tablist"
        aria-label={isPt ? 'Unidades B2' : 'B2 Units'}
      >
        {EXERCISE_UNITS.map((unit) => {
          const isSelected = unit.id === activeUnitId;
          const itemsForUnit = EXERCISE_ITEMS.filter((i) => i.unitId === unit.id);
          const doneCount = itemsForUnit.filter((i) => isItemAnswered(i, answers[i.id])).length;

          return (
            <button
              key={unit.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveUnitId(unit.id);
                setCategoryFilter('all');
                setKindFilter('all');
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

      {/* Active Unit Summary & Filters */}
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

        {/* Category & Format Filters */}
        <div className="mt-5 flex flex-col gap-3 border-t border-paper-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', ...availableCategories] as const).map((cat) => (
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

          {availableKinds.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', ...availableKinds] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setKindFilter(kind)}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                    kindFilter === kind
                      ? 'border-paper-ink bg-paper-surface text-paper-ink font-semibold'
                      : 'border-paper-border bg-paper-bg text-paper-muted hover:text-paper-ink'
                  }`}
                >
                  {KIND_LABELS[locale][kind]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Exercise Cards */}
      <div className="mt-6 space-y-4">
        {visibleItems.map((item, idx) => {
          const savedVal = answers[item.id];
          const hasAnswered = isItemAnswered(item, savedVal);
          const isCorrect = isItemCorrect(item, savedVal);

          return (
            <article
              key={item.id}
              className="rounded-xl border border-paper-border bg-paper-bg p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-paper-muted">
                  <span className="font-semibold tabular-nums text-paper-ink">
                    {idx + 1}.
                  </span>
                  <span className="rounded border border-paper-border bg-paper-surface px-2 py-0.5 text-[11px] font-medium">
                    {CATEGORY_LABELS[locale][item.category]}
                  </span>
                  <span className="rounded border border-paper-border/70 bg-paper-bg px-2 py-0.5 text-[11px]">
                    {KIND_LABELS[locale][item.kind]}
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

              {item.kind === 'fill-blank' ? (
                <form
                  className="mt-4 flex flex-col gap-2.5 sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCheckFillBlank(item.id);
                  }}
                >
                  <input
                    type="text"
                    value={drafts[item.id] ?? ''}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder={isPt ? item.placeholderPt : item.placeholderEn}
                    aria-label={item.topic}
                    className="flex-1 rounded-lg border border-paper-border bg-paper-surface/60 px-3.5 py-2.5 text-sm text-paper-ink placeholder:text-paper-muted focus:border-paper-ink focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="rounded-lg border border-paper-ink bg-paper-ink px-4 py-2.5 text-xs font-medium text-paper-bg transition hover:opacity-90"
                    >
                      {isPt ? 'Verificar' : 'Check'}
                    </button>
                    {!hasAnswered && (
                      <button
                        type="button"
                        onClick={() => handleRevealFillBlank(item.id, item.displayAnswer)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-paper-border bg-paper-surface px-3 py-2.5 text-xs font-medium text-paper-muted transition hover:text-paper-ink"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {isPt ? 'Ver resposta' : 'Reveal'}
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div
                  className={`mt-4 grid gap-2.5 ${
                    item.kind === 'error-spot' ? 'sm:grid-cols-1' : 'sm:grid-cols-3'
                  }`}
                >
                  {item.options.map((opt, optIdx) => {
                    const isPicked = savedVal === optIdx;
                    const isRightOption = optIdx === item.correctIndex;

                    let style =
                      'border-paper-border bg-paper-surface/50 text-paper-ink hover:border-paper-ink/40';
                    if (hasAnswered) {
                      if (isRightOption) {
                        style =
                          'border-emerald-700/50 bg-emerald-700/10 text-emerald-900 dark:text-emerald-200 font-medium';
                      } else if (isPicked) {
                        style = 'border-amber-700/50 bg-amber-700/10 text-paper-ink';
                      } else {
                        style =
                          'border-paper-border/60 bg-paper-bg text-paper-muted opacity-70';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectOption(item.id, optIdx)}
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
              )}

              {hasAnswered && (
                <div className="mt-4 rounded-lg border border-paper-border bg-paper-surface/60 px-4 py-3 text-sm">
                  <p className="font-medium text-paper-ink">
                    {isCorrect
                      ? isPt
                        ? 'Correto.'
                        : 'Correct.'
                      : item.kind === 'fill-blank'
                        ? isPt
                          ? `Resposta recomendada: ${item.displayAnswer}.`
                          : `Recommended answer: ${item.displayAnswer}.`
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
