import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  ExternalLink,
  Globe2,
  Library,
  Volume2,
} from 'lucide-react';
import {
  GRAMMAR_REFERENCES,
  NARRATIVE_TENSES,
  PHRASAL_VERBS,
  REGIONAL_COMPARISONS,
  type SpeechAccent,
} from '../data/foundations';
import type { Locale } from '../lib/i18n';

type TabId = 'tenses' | 'phrasals' | 'varieties' | 'references';
type VarietyFilter = 'all' | 'spelling' | 'vocabulary';

interface FoundationsGuideProps {
  locale: Locale;
}

const ACCENT_LABEL: Record<SpeechAccent, string> = {
  'en-CA': 'EN-CA',
  'en-US': 'EN-US',
  'en-GB': 'EN-UK',
};

const ACCENT_BADGE_CLASS: Record<SpeechAccent, string> = {
  'en-CA': 'border-country-ca/30 text-country-ca',
  'en-US': 'border-country-us/30 text-country-us',
  'en-GB': 'border-country-uk/30 text-country-uk',
};

export default function FoundationsGuide({ locale }: FoundationsGuideProps) {
  const isPt = locale === 'pt-br';
  const [activeTab, setActiveTab] = useState<TabId>('tenses');
  const [varietyFilter, setVarietyFilter] = useState<VarietyFilter>('all');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechSupported(false);
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = useCallback((id: string, text: string, accent: SpeechAccent) => {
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
  }, [speakingId]);

  const tabs: Array<{ id: TabId; label: string; icon: typeof Clock }> = [
    {
      id: 'tenses',
      label: isPt ? 'Tempos Narrativos' : 'Narrative Tenses',
      icon: Clock,
    },
    {
      id: 'phrasals',
      label: 'Phrasal Verbs',
      icon: BookOpen,
    },
    {
      id: 'varieties',
      label: 'EN-CA vs EN-US vs EN-UK',
      icon: Globe2,
    },
    {
      id: 'references',
      label: isPt ? 'Referências de Gramática' : 'Grammar References',
      icon: Library,
    },
  ];

  const filteredComparisons = REGIONAL_COMPARISONS.filter((item) =>
    varietyFilter === 'all' ? true : item.category === varietyFilter,
  );

  return (
    <section aria-label={isPt ? 'Guia de Fundamentos' : 'Foundations Guide'}>
      {/* Tab Navigation */}
      <div
        role="tablist"
        aria-label={isPt ? 'Seções de fundamentos' : 'Foundations sections'}
        className="flex flex-wrap gap-2 border-b border-paper-border pb-4"
      >
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition ${
                active
                  ? 'border-paper-ink bg-paper-ink text-paper-bg'
                  : 'border-paper-border bg-paper-surface text-paper-muted hover:border-paper-ink/40 hover:text-paper-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Narrative Tenses */}
      {activeTab === 'tenses' && (
        <div role="tabpanel" className="mt-8 space-y-6">
          <div className="max-w-2xl">
            <h2 className="font-serif text-2xl font-medium text-paper-ink">
              {isPt
                ? 'Os Três Tempos da Narrativa Histórica'
                : 'The Three Tenses of Historical Storytelling'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-paper-muted">
              {isPt
                ? 'Quase toda crônica histórica combina estes três tempos verbais para situar o leitor no tempo: o que aconteceu em sequência, o que estava em curso ao fundo e o que já havia ocorrido antes.'
                : 'Almost every historical chronicle relies on these three verb tenses to orient the reader: what happened next, what was unfolding in the background, and what had already taken place earlier.'}
            </p>
          </div>

          <div className="space-y-6">
            {NARRATIVE_TENSES.map((tense) => (
              <article
                key={tense.id}
                className="rounded-lg border border-paper-border bg-paper-surface/60 p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl font-medium text-paper-ink">
                      {tense.name}
                      {isPt && (
                        <span className="ml-2 font-sans text-sm font-normal text-paper-muted">
                          — {tense.ptName}
                        </span>
                      )}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-paper-ink/90">
                      {isPt ? tense.role.pt : tense.role.en}
                    </p>
                  </div>
                  <code className="rounded border border-paper-border bg-paper-bg px-2.5 py-1 font-mono text-xs text-paper-ink">
                    {tense.formula}
                  </code>
                </div>

                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-paper-muted">
                  {isPt ? tense.explanation.pt : tense.explanation.en}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium uppercase tracking-wide text-paper-muted">
                    {isPt ? 'Marcadores comuns:' : 'Signal words:'}
                  </span>
                  {tense.signalWords.map((word) => (
                    <span
                      key={word}
                      className="rounded border border-paper-border bg-paper-bg px-2 py-0.5 text-xs text-paper-muted"
                    >
                      {word}
                    </span>
                  ))}
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {tense.examples.map((ex, idx) => {
                    const playId = `tense-${tense.id}-${idx}`;
                    const isPlaying = speakingId === playId;
                    return (
                      <div
                        key={playId}
                        className="flex flex-col justify-between rounded-md border border-paper-border bg-paper-bg p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-paper-muted">
                              {isPt ? ex.context.pt : ex.context.en}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${ACCENT_BADGE_CLASS[ex.accent]}`}
                            >
                              {ACCENT_LABEL[ex.accent]}
                            </span>
                          </div>
                          <p className="mt-2 font-serif text-base leading-relaxed text-paper-ink">
                            “{ex.en}”
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-paper-muted">
                            {ex.pt}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-paper-border/70 pt-2.5">
                          <span className="text-xs text-paper-muted">
                            {isPt ? 'Foco:' : 'Focus:'}{' '}
                            <strong className="font-medium text-paper-ink">
                              {ex.highlight}
                            </strong>
                          </span>
                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() => speak(playId, ex.en, ex.accent)}
                              aria-label={
                                isPt
                                  ? `Ouvir exemplo: ${ex.en}`
                                  : `Listen to example: ${ex.en}`
                              }
                              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition ${
                                isPlaying
                                  ? 'border-paper-ink bg-paper-ink text-paper-bg'
                                  : 'border-paper-border bg-paper-surface text-paper-ink hover:border-paper-ink/40'
                              }`}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              <span>
                                {isPlaying
                                  ? isPt
                                    ? 'Parar'
                                    : 'Stop'
                                  : isPt
                                    ? 'Ouvir'
                                    : 'Listen'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Essential Phrasal Verbs */}
      {activeTab === 'phrasals' && (
        <div role="tabpanel" className="mt-8 space-y-6">
          <div className="max-w-2xl">
            <h2 className="font-serif text-2xl font-medium text-paper-ink">
              {isPt
                ? '8 Phrasal Verbs Essenciais para Ler História'
                : '8 Essential Phrasal Verbs for Reading History'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-paper-muted">
              {isPt
                ? 'Em biografias, crônicas e artigos históricos, verbos frasais aparecem constantemente para descrever expedições, conflitos, reformas e tradições.'
                : 'In historical essays and biographies, phrasal verbs carry the momentum of expeditions, conflicts, civic reforms, and generational memory.'}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {PHRASAL_VERBS.map((item) => {
              const playId = `phrasal-${item.verb}`;
              const isPlaying = speakingId === playId;
              return (
                <article
                  key={item.verb}
                  className="flex flex-col justify-between rounded-lg border border-paper-border bg-paper-surface/60 p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-xl font-medium text-paper-ink">
                          {item.verb}
                        </h3>
                        <p className="mt-0.5 text-sm font-medium text-paper-ink/85">
                          {item.pt}
                        </p>
                      </div>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[11px] font-medium ${ACCENT_BADGE_CLASS[item.accent]}`}
                      >
                        {ACCENT_LABEL[item.accent]}
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-paper-muted">
                      {item.meaningEn}
                    </p>

                    <div className="mt-4 rounded-md border border-paper-border bg-paper-bg p-3.5">
                      <p className="font-serif text-sm leading-relaxed text-paper-ink">
                        “{item.exampleEn}”
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-paper-muted">
                        {item.examplePt}
                      </p>
                    </div>
                  </div>

                  {speechSupported && (
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          speak(playId, item.exampleEn, item.accent)
                        }
                        aria-label={
                          isPt
                            ? `Ouvir exemplo com ${item.verb}`
                            : `Listen to example for ${item.verb}`
                        }
                        className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition ${
                          isPlaying
                            ? 'border-paper-ink bg-paper-ink text-paper-bg'
                            : 'border-paper-border bg-paper-bg text-paper-ink hover:border-paper-ink/40'
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>
                          {isPlaying
                            ? isPt
                              ? 'Parar'
                              : 'Stop'
                            : isPt
                              ? 'Ouvir frase'
                              : 'Listen'}
                        </span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: EN-CA vs EN-US vs EN-UK */}
      {activeTab === 'varieties' && (
        <div role="tabpanel" className="mt-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-serif text-2xl font-medium text-paper-ink">
                {isPt
                  ? 'Variedades Regionais: Canadá, EUA e Reino Unido'
                  : 'Regional Varieties: Canada, USA & United Kingdom'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-paper-muted">
                {isPt
                  ? 'O inglês canadense ocupa uma ponte fascinante: preserva a ortografia britânica em muitas palavras, mas compartilha grande parte do vocabulário cotidiano norte-americano.'
                  : 'Canadian English sits on a distinctive bridge: it preserves British spelling in many words while sharing much of its everyday vocabulary with North America.'}
              </p>
            </div>

            <div
              className="flex items-center gap-1.5 rounded-md border border-paper-border bg-paper-surface p-1"
              role="group"
              aria-label={isPt ? 'Filtrar comparações' : 'Filter comparisons'}
            >
              {(
                [
                  { id: 'all', label: isPt ? 'Todos' : 'All' },
                  { id: 'spelling', label: isPt ? 'Ortografia' : 'Spelling' },
                  { id: 'vocabulary', label: isPt ? 'Vocabulário' : 'Vocabulary' },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVarietyFilter(id)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                    varietyFilter === id
                      ? 'bg-paper-bg text-paper-ink shadow-sm'
                      : 'text-paper-muted hover:text-paper-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-paper-border bg-paper-surface/40">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-paper-border bg-paper-surface text-xs uppercase tracking-wide text-paper-muted">
                  <th className="px-4 py-3 font-medium">
                    {isPt ? 'Conceito' : 'Concept'}
                  </th>
                  <th className="px-4 py-3 font-medium text-country-ca">
                    EN-CA · Canada
                  </th>
                  <th className="px-4 py-3 font-medium text-country-us">
                    EN-US · USA
                  </th>
                  <th className="px-4 py-3 font-medium text-country-uk">
                    EN-UK · UK
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-border">
                {filteredComparisons.map((row) => {
                  const caId = `var-${row.id}-ca`;
                  const usId = `var-${row.id}-us`;
                  const ukId = `var-${row.id}-uk`;

                  return (
                    <tr key={row.id} className="bg-paper-bg/70 align-top">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-paper-ink">
                            {isPt ? row.concept.pt : row.concept.en}
                          </span>
                          <span className="rounded border border-paper-border bg-paper-surface px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-paper-muted">
                            {row.category === 'spelling'
                              ? isPt
                                ? 'Ortografia'
                                : 'Spelling'
                              : isPt
                                ? 'Vocabulário'
                                : 'Vocab'}
                          </span>
                        </div>
                        <p className="mt-1 max-w-xs text-xs leading-relaxed text-paper-muted">
                          {isPt ? row.note.pt : row.note.en}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-base text-paper-ink">
                            {row.ca}
                          </span>
                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() => speak(caId, row.speakCa, 'en-CA')}
                              aria-label={`Listen to Canadian English: ${row.speakCa}`}
                              title="EN-CA"
                              className={`rounded border p-1 transition ${
                                speakingId === caId
                                  ? 'border-country-ca bg-country-ca text-white'
                                  : 'border-paper-border text-paper-muted hover:border-country-ca/50 hover:text-country-ca'
                              }`}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-base text-paper-ink">
                            {row.us}
                          </span>
                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() => speak(usId, row.speakUs, 'en-US')}
                              aria-label={`Listen to American English: ${row.speakUs}`}
                              title="EN-US"
                              className={`rounded border p-1 transition ${
                                speakingId === usId
                                  ? 'border-country-us bg-country-us text-white'
                                  : 'border-paper-border text-paper-muted hover:border-country-us/50 hover:text-country-us'
                              }`}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-base text-paper-ink">
                            {row.uk}
                          </span>
                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() => speak(ukId, row.speakUk, 'en-GB')}
                              aria-label={`Listen to British English: ${row.speakUk}`}
                              title="EN-UK"
                              className={`rounded border p-1 transition ${
                                speakingId === ukId
                                  ? 'border-country-uk bg-country-uk text-white'
                                  : 'border-paper-border text-paper-muted hover:border-country-uk/50 hover:text-country-uk'
                              }`}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Grammar & Varieties References */}
      {activeTab === 'references' && (
        <div role="tabpanel" className="mt-8 space-y-6">
          <div className="max-w-2xl">
            <h2 className="font-serif text-2xl font-medium text-paper-ink">
              {isPt
                ? 'Referências Curadas de Gramática e Variedades'
                : 'Curated Grammar & Varieties References'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-paper-muted">
              {isPt
                ? 'Cinco fontes confiáveis para consultar regras gramaticais, transcrições fonéticas e diferenças oficiais entre o inglês do Canadá, dos EUA e do Reino Unido.'
                : 'Five authoritative references for checking grammar rules, phonetic transcriptions, and official usage across Canadian, American, and British English.'}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {GRAMMAR_REFERENCES.map((ref) => (
              <a
                key={ref.id}
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-lg border border-paper-border bg-paper-surface/60 p-5 transition hover:border-paper-ink/40 hover:bg-paper-surface"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-serif text-lg font-medium text-paper-ink group-hover:underline">
                      {ref.title}
                    </h3>
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-paper-muted transition group-hover:text-paper-ink" />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-paper-muted">
                    {isPt ? ref.description.pt : ref.description.en}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-paper-border/70 pt-3 text-xs text-paper-muted">
                  <span className="rounded border border-paper-border bg-paper-bg px-2 py-0.5 font-medium">
                    {ref.regionLabel}
                  </span>
                  <span className="truncate pl-3 font-mono text-[11px] opacity-80">
                    {ref.url.replace(/^https:\/\//, '')}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
