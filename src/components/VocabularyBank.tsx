import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Download,
  Landmark,
  Trash2,
  Volume2,
} from 'lucide-react';
import { getFoundationsPath, getStoryPath, type Locale } from '../lib/i18n';
import {
  getSavedWords,
  makeWordKey,
  removeSavedWord,
  type RegionTag,
  type SavedWord,
} from '../lib/storage';
import { exportVocabToCsv, exportVocabToJson } from '../lib/vocabExport';

export interface VocabularyBankProps {
  locale: Locale;
}

const GROUP_ORDER: RegionTag[] = ['CA', 'US', 'UK', 'ALL'];

const BADGE_STYLE: Record<RegionTag, string> = {
  CA: 'border-country-ca/30 text-country-ca bg-country-ca/5',
  US: 'border-country-us/30 text-country-us bg-country-us/5',
  UK: 'border-country-uk/30 text-country-uk bg-country-uk/5',
  ALL: 'border-paper-border text-paper-muted bg-paper-surface',
};

const GROUP_ACCENT_DOT: Record<RegionTag, string> = {
  CA: 'bg-country-ca',
  US: 'bg-country-us',
  UK: 'bg-country-uk',
  ALL: 'bg-paper-muted',
};

const REGION_TAG_LABEL: Record<RegionTag, string> = {
  CA: 'EN-CA',
  US: 'EN-US',
  UK: 'EN-UK',
  ALL: 'EN-ALL',
};

const SPEECH_LANG: Record<RegionTag, 'en-CA' | 'en-US' | 'en-GB'> = {
  CA: 'en-CA',
  US: 'en-US',
  UK: 'en-GB',
  ALL: 'en-US',
};

function getGroupMeta(group: RegionTag, isPt: boolean): { title: string; subtitle: string } {
  switch (group) {
    case 'CA':
      return {
        title: isPt ? 'Canadá (EN-CA)' : 'Canada (EN-CA)',
        subtitle: isPt
          ? 'Vocabulário de histórias canadenses'
          : 'Vocabulary from Canadian stories',
      };
    case 'US':
      return {
        title: isPt ? 'Estados Unidos (EN-US)' : 'United States (EN-US)',
        subtitle: isPt
          ? 'Vocabulário de histórias norte-americanas'
          : 'Vocabulary from American stories',
      };
    case 'UK':
      return {
        title: isPt ? 'Reino Unido (EN-UK)' : 'United Kingdom (EN-UK)',
        subtitle: isPt
          ? 'Vocabulário de histórias britânicas'
          : 'Vocabulary from British stories',
      };
    case 'ALL':
      return {
        title: isPt ? 'Fundamentos Cívicos & Geral' : 'Civic Foundations & General',
        subtitle: isPt
          ? 'Termos fundamentais compartilhados entre os três países'
          : 'Shared foundational vocabulary across all three countries',
      };
  }
}

function getSourceStoryHref(locale: Locale, word: SavedWord): string | null {
  if (!word.storySlug || word.storySlug === 'civic-foundations') {
    return null;
  }
  if (word.storySlug.includes('/')) {
    const [dir, slug] = word.storySlug.split('/');
    if (dir && slug) {
      return getStoryPath(locale, dir.toLowerCase(), slug);
    }
  }
  if (word.country === 'CA' || word.country === 'US' || word.country === 'UK') {
    return getStoryPath(locale, word.country.toLowerCase(), word.storySlug);
  }
  return null;
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function VocabularyBank({ locale }: VocabularyBankProps) {
  const isPt = locale === 'pt-br';
  const [words, setWords] = useState<SavedWord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  useEffect(() => {
    setWords(getSavedWords());
    setHydrated(true);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const groupedWords = useMemo(() => {
    const groups: Record<RegionTag, SavedWord[]> = {
      CA: [],
      US: [],
      UK: [],
      ALL: [],
    };
    for (const word of words) {
      const key: RegionTag =
        word.country === 'CA' || word.country === 'US' || word.country === 'UK'
          ? word.country
          : 'ALL';
      groups[key].push(word);
    }
    return GROUP_ORDER.map((group) => ({
      group,
      items: groups[group],
    })).filter((entry) => entry.items.length > 0);
  }, [words]);

  function handleSpeak(word: SavedWord) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const key = makeWordKey(word.country, word.term);
    const langTag: RegionTag =
      word.region === 'CA' || word.region === 'US' || word.region === 'UK'
        ? word.region
        : word.country;
    const lang = SPEECH_LANG[langTag] ?? 'en-US';

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word.term);
    utterance.lang = lang;
    utterance.rate = 0.92;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => setSpeakingKey(key);
    utterance.onend = () => setSpeakingKey((prev) => (prev === key ? null : prev));
    utterance.onerror = () => setSpeakingKey((prev) => (prev === key ? null : prev));

    window.speechSynthesis.speak(utterance);
  }

  function handleRemove(word: SavedWord) {
    const next = removeSavedWord(word.country, word.term);
    setWords(next);
  }

  function handleExportJson() {
    if (words.length === 0) return;
    const json = exportVocabToJson(words);
    triggerFileDownload(json, 'ingles-com-historia-vocabulary.json', 'application/json;charset=utf-8');
  }

  function handleExportCsv() {
    if (words.length === 0) return;
    const csv = exportVocabToCsv(words);
    triggerFileDownload(csv, 'ingles-com-historia-vocabulary.csv', 'text/csv;charset=utf-8');
  }

  const countLabel = isPt
    ? words.length === 1
      ? '1 palavra salva'
      : `${words.length} palavras salvas`
    : words.length === 1
      ? '1 saved word'
      : `${words.length} saved words`;

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-paper-border bg-paper-surface/60 px-5 py-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-paper-ink">
          <Bookmark className="h-4 w-4 text-paper-muted" />
          <span>{hydrated ? countLabel : isPt ? 'Carregando...' : 'Loading...'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={words.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-paper-border bg-paper-bg px-3 py-1.5 text-xs font-medium text-paper-ink transition hover:border-paper-ink/40 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isPt ? 'Exportar JSON' : 'Export JSON'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={words.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-paper-border bg-paper-bg px-3 py-1.5 text-xs font-medium text-paper-ink transition hover:border-paper-ink/40 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isPt ? 'Exportar CSV' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {hydrated && words.length === 0 && (
        <section className="mt-10 rounded-2xl border border-paper-border bg-paper-surface/40 px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-paper-border bg-paper-bg text-paper-muted">
            <Bookmark className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-medium text-paper-ink">
            {isPt ? 'Seu caderno de vocabulário ainda está em branco' : 'Your vocabulary notebook is quiet for now'}
          </h2>
          <p className="mx-auto mt-3 max-w-md font-serif text-base leading-relaxed text-paper-muted">
            {isPt
              ? 'Ao ler uma história ou explorar os Fundamentos, clique em qualquer termo sublinhado para ouvir a pronúncia e salvá-lo aqui.'
              : 'While reading a story or exploring Foundations, click any dotted term to hear its pronunciation and save it here.'}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href={`/${locale}/#stories`}
              className="inline-flex items-center gap-2 rounded-lg border border-paper-ink bg-paper-ink px-4 py-2 text-sm font-medium text-paper-bg transition hover:opacity-90"
            >
              <BookOpen className="h-4 w-4" />
              <span>{isPt ? 'Explorar Histórias' : 'Browse Stories'}</span>
            </a>
            <a
              href={getFoundationsPath(locale)}
              className="inline-flex items-center gap-2 rounded-lg border border-paper-border bg-paper-bg px-4 py-2 text-sm font-medium text-paper-ink transition hover:border-paper-ink/40"
            >
              <Landmark className="h-4 w-4" />
              <span>{isPt ? 'Ir para Fundamentos' : 'Visit Foundations'}</span>
            </a>
          </div>
        </section>
      )}

      {/* Grouped Vocabulary Sections */}
      {hydrated && groupedWords.length > 0 && (
        <div className="mt-10 space-y-12">
          {groupedWords.map(({ group, items }) => {
            const meta = getGroupMeta(group, isPt);
            return (
              <section key={group} aria-labelledby={`vocab-group-${group}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-paper-border pb-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${GROUP_ACCENT_DOT[group]}`}
                      aria-hidden="true"
                    />
                    <h2
                      id={`vocab-group-${group}`}
                      className="font-serif text-2xl font-medium text-paper-ink"
                    >
                      {meta.title}
                    </h2>
                  </div>
                  <span className="text-xs uppercase tracking-wider text-paper-muted">
                    {items.length}{' '}
                    {isPt
                      ? items.length === 1
                        ? 'termo'
                        : 'termos'
                      : items.length === 1
                        ? 'term'
                        : 'terms'}
                  </span>
                </div>
                <p className="mt-2 text-sm text-paper-muted">{meta.subtitle}</p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {items.map((word) => {
                    const wordKey = makeWordKey(word.country, word.term);
                    const storyHref = getSourceStoryHref(locale, word);
                    const isSpeaking = speakingKey === wordKey;
                    const badgeRegion: RegionTag =
                      word.region === 'CA' || word.region === 'US' || word.region === 'UK'
                        ? word.region
                        : 'ALL';

                    return (
                      <article
                        key={wordKey}
                        className="flex flex-col justify-between rounded-xl border border-paper-border bg-paper-bg p-5 transition hover:border-paper-ink/25"
                      >
                        <div>
                          {/* Card Header */}
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-serif text-xl font-medium text-paper-ink">
                                {word.term}
                              </h3>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-paper-muted">
                                <span className="font-mono">{word.ipa}</span>
                                <span aria-hidden="true">·</span>
                                <span className="italic">{word.pos}</span>
                              </div>
                            </div>

                            <span
                              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${BADGE_STYLE[badgeRegion]}`}
                            >
                              {REGION_TAG_LABEL[badgeRegion]}
                            </span>
                          </div>

                          {/* Translation & Definition */}
                          <div className="mt-4 space-y-2 border-t border-paper-border/70 pt-3">
                            <p className="text-sm font-medium text-paper-ink">
                              <span className="mr-1.5 text-[11px] font-normal uppercase tracking-wider text-paper-muted">
                                PT-BR
                              </span>
                              {word.pt}
                            </p>
                            <p className="font-serif text-sm leading-relaxed text-paper-muted">
                              {word.definition}
                            </p>
                          </div>
                        </div>

                        {/* Card Footer */}
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-paper-border/70 pt-3">
                          <div className="min-w-0 flex-1 text-xs text-paper-muted">
                            {storyHref ? (
                              <a
                                href={storyHref}
                                className="inline-flex max-w-full items-center gap-1 truncate text-paper-muted underline decoration-paper-border underline-offset-4 transition hover:text-paper-ink hover:decoration-paper-ink/50"
                                title={word.storyTitle}
                              >
                                <span className="truncate">{word.storyTitle}</span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                              </a>
                            ) : (
                              <span className="block truncate" title={word.storyTitle}>
                                {word.storyTitle ||
                                  (isPt ? 'Fundamentos Cívicos' : 'Civic Foundations')}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSpeak(word)}
                              aria-label={
                                isPt
                                  ? `Ouvir pronúncia de ${word.term}`
                                  : `Listen to pronunciation of ${word.term}`
                              }
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs transition ${
                                isSpeaking
                                  ? 'border-paper-ink bg-paper-surface text-paper-ink'
                                  : 'border-paper-border text-paper-muted hover:border-paper-ink/40 hover:text-paper-ink'
                              }`}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              <span>{isPt ? 'Ouvir' : 'Listen'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemove(word)}
                              aria-label={
                                isPt ? `Remover ${word.term}` : `Remove ${word.term}`
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-paper-border px-2.5 py-1 text-xs text-paper-muted transition hover:border-country-ca/40 hover:text-country-ca"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>{isPt ? 'Remover' : 'Remove'}</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
