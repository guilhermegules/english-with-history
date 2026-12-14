import { useCallback, useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, Eye, EyeOff, Volume2 } from 'lucide-react';
import { CIVIC_VOCABULARY, type CivicVocabItem } from '../data/civicVocabulary';
import type { Locale } from '../lib/i18n';
import {
  getSavedWords,
  makeWordKey,
  toggleSavedWord,
  type RegionTag,
} from '../lib/storage';

interface CivicVocabCardsProps {
  locale: Locale;
  compact?: boolean;
}

const REGION_STYLE: Record<RegionTag, { badge: string; labelEn: string; labelPt: string }> = {
  CA: {
    badge: 'border-country-ca/35 text-country-ca bg-paper-bg',
    labelEn: 'EN-CA',
    labelPt: 'EN-CA',
  },
  US: {
    badge: 'border-country-us/35 text-country-us bg-paper-bg',
    labelEn: 'EN-US',
    labelPt: 'EN-US',
  },
  UK: {
    badge: 'border-country-uk/35 text-country-uk bg-paper-bg',
    labelEn: 'EN-UK',
    labelPt: 'EN-UK',
  },
  ALL: {
    badge: 'border-paper-border text-paper-muted bg-paper-bg',
    labelEn: 'Global',
    labelPt: 'Geral',
  },
};

export default function CivicVocabCards({
  locale,
  compact = false,
}: CivicVocabCardsProps) {
  const isPt = locale === 'pt-br';
  const [savedKeys, setSavedKeys] = useState<Set<string>>(() => new Set());
  const [revealedPt, setRevealedPt] = useState<Record<string, boolean>>({});
  const [regionFilter, setRegionFilter] = useState<'ALL_FILTER' | RegionTag>('ALL_FILTER');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    const existing = getSavedWords();
    setSavedKeys(new Set(existing.map((w) => makeWordKey(w.country, w.term))));

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechSupported(false);
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = useCallback(
    (id: string, text: string, accent: CivicVocabItem['accent']) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;

      if (speakingId === id && synth.speaking) {
        synth.cancel();
        setSpeakingId(null);
        return;
      }

      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = accent;
      utterance.rate = 0.94;

      const voices = synth.getVoices();
      const exactVoice = voices.find(
        (v) => v.lang.toLowerCase() === accent.toLowerCase(),
      );
      const fallbackVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith('en'),
      );
      if (exactVoice) {
        utterance.voice = exactVoice;
      } else if (fallbackVoice) {
        utterance.voice = fallbackVoice;
      }

      utterance.onstart = () => setSpeakingId(id);
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);

      setSpeakingId(id);
      synth.speak(utterance);
    },
    [speakingId],
  );

  function handleToggleSave(item: CivicVocabItem) {
    const result = toggleSavedWord({
      term: item.term,
      ipa: item.ipa,
      region: item.region,
      pos: item.pos,
      pt: item.pt,
      definition: item.definition,
      storySlug: 'civic-foundations',
      storyTitle: 'Historical & Civic Vocabulary',
      country: item.region,
    });
    setSavedKeys(new Set(result.list.map((w) => makeWordKey(w.country, w.term))));
  }

  function handleTogglePt(term: string) {
    setRevealedPt((prev) => ({ ...prev, [term]: !prev[term] }));
  }

  const visibleItems =
    compact || regionFilter === 'ALL_FILTER'
      ? CIVIC_VOCABULARY
      : CIVIC_VOCABULARY.filter((item) => item.region === regionFilter);

  return (
    <div className="space-y-5">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={isPt ? 'Filtrar por região' : 'Filter by region'}
          >
            {(
              [
                { id: 'ALL_FILTER', label: isPt ? 'Todos (8)' : 'All (8)' },
                { id: 'CA', label: 'EN-CA' },
                { id: 'US', label: 'EN-US' },
                { id: 'UK', label: 'EN-UK' },
                { id: 'ALL', label: isPt ? 'Geral' : 'Global' },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setRegionFilter(id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  regionFilter === id
                    ? 'border-paper-ink bg-paper-ink text-paper-bg'
                    : 'border-paper-border bg-paper-surface text-paper-muted hover:text-paper-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="text-xs text-paper-muted">
            {isPt
              ? 'Salve termos no seu caderno pessoal de vocabulário.'
              : 'Bookmark terms to build your personal vocabulary notebook.'}
          </p>
        </div>
      )}

      <div
        className={`grid gap-4 ${
          compact ? 'sm:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2'
        }`}
      >
        {visibleItems.map((item) => {
          const key = makeWordKey(item.region, item.term);
          const isSaved = savedKeys.has(key);
          const showPtExample = Boolean(revealedPt[item.term]);
          const regionMeta = REGION_STYLE[item.region];
          const termPlayId = `civic-term-${item.term}`;
          const exPlayId = `civic-ex-${item.term}`;

          return (
            <article
              key={item.term}
              className={`flex flex-col justify-between rounded-lg border border-paper-border bg-paper-surface/60 transition hover:border-paper-ink/30 ${
                compact ? 'p-4' : 'p-5'
              }`}
            >
              <div>
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`font-serif font-medium text-paper-ink ${
                          compact ? 'text-lg' : 'text-xl'
                        }`}
                      >
                        {item.term}
                      </h3>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${regionMeta.badge}`}
                      >
                        {isPt ? regionMeta.labelPt : regionMeta.labelEn}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-paper-muted">
                      <span className="font-mono">{item.ipa}</span>
                      <span>·</span>
                      <span className="italic">{item.pos}</span>
                    </div>
                  </div>

                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() => speak(termPlayId, item.term, item.accent)}
                      aria-label={
                        isPt
                          ? `Ouvir pronúncia de ${item.term}`
                          : `Listen to pronunciation of ${item.term}`
                      }
                      title={isPt ? 'Ouvir pronúncia' : 'Play pronunciation'}
                      className={`shrink-0 rounded-md border p-1.5 transition ${
                        speakingId === termPlayId
                          ? 'border-paper-ink bg-paper-ink text-paper-bg'
                          : 'border-paper-border bg-paper-bg text-paper-muted hover:border-paper-ink/40 hover:text-paper-ink'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Translation & Definition */}
                <p className="mt-2.5 text-sm font-medium text-paper-ink">
                  {item.pt}
                </p>
                <p
                  className={`mt-1 leading-relaxed text-paper-muted ${
                    compact ? 'text-xs' : 'text-xs sm:text-sm'
                  }`}
                >
                  {item.definition}
                </p>

                {/* Contextual Example */}
                <div className="mt-3.5 rounded-md border border-paper-border bg-paper-bg p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`font-serif leading-relaxed text-paper-ink ${
                        compact ? 'text-xs' : 'text-sm'
                      }`}
                    >
                      “{item.exampleEn}”
                    </p>
                    {speechSupported && !compact && (
                      <button
                        type="button"
                        onClick={() =>
                          speak(exPlayId, item.exampleEn, item.accent)
                        }
                        aria-label={
                          isPt
                            ? `Ouvir frase de exemplo com ${item.term}`
                            : `Listen to example sentence for ${item.term}`
                        }
                        title={isPt ? 'Ouvir exemplo' : 'Listen to example'}
                        className={`mt-0.5 shrink-0 rounded border p-1 transition ${
                          speakingId === exPlayId
                            ? 'border-paper-ink bg-paper-ink text-paper-bg'
                            : 'border-paper-border text-paper-muted hover:text-paper-ink'
                        }`}
                      >
                        <Volume2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {showPtExample && (
                    <p className="mt-2 border-t border-paper-border/70 pt-2 text-xs leading-relaxed text-paper-muted">
                      {item.examplePt}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => handleTogglePt(item.term)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-paper-muted transition hover:text-paper-ink"
                  >
                    {showPtExample ? (
                      <>
                        <EyeOff className="h-3 w-3" />
                        <span>
                          {isPt ? 'Ocultar PT-BR' : 'Hide PT-BR'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" />
                        <span>
                          {isPt ? 'Ver tradução PT-BR' : 'Show PT-BR'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Footer Action */}
              <div className="mt-4 flex items-center justify-end border-t border-paper-border/70 pt-3">
                <button
                  type="button"
                  onClick={() => handleToggleSave(item)}
                  aria-pressed={isSaved}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                    isSaved
                      ? 'border-paper-ink bg-paper-ink text-paper-bg'
                      : 'border-paper-border bg-paper-bg text-paper-ink hover:border-paper-ink/40'
                  }`}
                >
                  {isSaved ? (
                    <>
                      <BookmarkCheck className="h-3.5 w-3.5" />
                      <span>{isPt ? 'Salvo' : 'Saved'}</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>{isPt ? 'Salvar palavra' : 'Save Word'}</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
