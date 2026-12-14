import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Clock } from 'lucide-react';
import { getReadStories, type CountryCode } from '../lib/storage';
import { filterStories, type StorySummary, type TierCode } from '../lib/storyUtils';
import { getStoryPath, type Locale } from '../lib/i18n';

interface StoryCatalogProps {
  locale: Locale;
  stories: StorySummary[];
}

const COUNTRY_BADGE: Record<CountryCode, string> = {
  CA: 'border-country-ca/30 text-country-ca bg-country-ca/5',
  US: 'border-country-us/30 text-country-us bg-country-us/5',
  UK: 'border-country-uk/30 text-country-uk bg-country-uk/5',
};

const COUNTRY_NAME: Record<Locale, Record<'ALL' | CountryCode, string>> = {
  'pt-br': {
    ALL: 'Todos',
    CA: 'Canadá',
    US: 'EUA',
    UK: 'Reino Unido',
  },
  en: {
    ALL: 'All',
    CA: 'Canada',
    US: 'USA',
    UK: 'UK',
  },
};

const TIER_LABELS: Record<Locale, Record<'ALL' | TierCode, string>> = {
  'pt-br': {
    ALL: 'Todos os níveis',
    'tier-1': 'Nível 1 · Primeiras Histórias (A1–A2)',
    'tier-2': 'Nível 2 · Leitores em Evolução (B1–B2)',
    'tier-3': 'Nível 3 · Crônicas Completas (C1)',
  },
  en: {
    ALL: 'All tiers',
    'tier-1': 'Tier 1 · First Stories (A1–A2)',
    'tier-2': 'Tier 2 · Growing Readers (B1–B2)',
    'tier-3': 'Tier 3 · Full Chronicles (C1)',
  },
};

export default function StoryCatalog({ locale, stories }: StoryCatalogProps) {
  const isPt = locale === 'pt-br';
  const [countryFilter, setCountryFilter] = useState<'ALL' | CountryCode>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | TierCode>('ALL');
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setReadIds(new Set(getReadStories()));
  }, []);

  const filtered = useMemo(
    () => filterStories(stories, countryFilter, tierFilter),
    [stories, countryFilter, tierFilter],
  );

  return (
    <div>
      {/* Filter Controls */}
      <div className="flex flex-col gap-4 rounded-xl border border-paper-border bg-paper-surface/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by country">
          {(['ALL', 'CA', 'US', 'UK'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setCountryFilter(code)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                countryFilter === code
                  ? 'border-paper-ink bg-paper-ink text-paper-bg'
                  : 'border-paper-border bg-paper-bg text-paper-muted hover:text-paper-ink'
              }`}
            >
              {COUNTRY_NAME[locale][code]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by difficulty tier">
          {(['ALL', 'tier-1', 'tier-2', 'tier-3'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                tierFilter === tier
                  ? 'border-paper-ink bg-paper-ink text-paper-bg'
                  : 'border-paper-border bg-paper-bg text-paper-muted hover:text-paper-ink'
              }`}
            >
              {tier === 'ALL'
                ? TIER_LABELS[locale].ALL
                : tier === 'tier-1'
                  ? 'A1–A2'
                  : tier === 'tier-2'
                    ? 'B1–B2'
                    : 'C1'}
            </button>
          ))}
        </div>
      </div>

      {/* Story Cards Grid */}
      {filtered.length > 0 ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {filtered.map((story) => {
            const isRead = readIds.has(story.id);
            const href = getStoryPath(locale, story.countryDir, story.slug);
            return (
              <a
                key={story.id}
                href={href}
                className="group flex flex-col overflow-hidden rounded-xl border border-paper-border bg-paper-bg shadow-sm transition hover:border-paper-ink/40 hover:shadow-md"
              >
                {/* Bookplate Artwork Frame — separated from title for crisp contrast in all themes */}
                <div className="overflow-hidden border-b border-paper-border bg-[#FAF9F6] p-2.5">
                  <img
                    src={story.coverImage}
                    alt={story.title}
                    loading="lazy"
                    className="aspect-[16/10] w-full rounded-lg object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                </div>

                {/* High-Contrast Editorial Card Body */}
                <div className="flex flex-1 flex-col justify-between bg-paper-bg p-5">
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${COUNTRY_BADGE[story.country]}`}
                        >
                          {story.country === 'UK' ? 'EN-UK' : story.accent.toUpperCase()}
                        </span>
                        <span className="rounded border border-paper-border bg-paper-surface px-2 py-0.5 text-[11px] font-medium text-paper-muted">
                          CEFR {story.cefr}
                        </span>
                      </div>

                      {isRead && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                          <Check className="h-3 w-3" />
                          {isPt ? 'Lida' : 'Read'}
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-xl font-semibold leading-snug text-paper-ink group-hover:underline">
                      {story.title}
                    </h3>
                    <p className="mt-2 font-serif text-sm leading-relaxed text-paper-muted">
                      {story.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-paper-border pt-3 text-xs text-paper-muted">
                    <span>{story.era}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {story.readingTime} {isPt ? 'min' : 'min read'}
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-paper-border bg-paper-surface/40 px-6 py-12 text-center">
          <BookOpen className="mx-auto h-6 w-6 text-paper-muted" />
          <h3 className="mt-3 font-serif text-xl font-medium text-paper-ink">
            {tierFilter === 'tier-3'
              ? isPt
                ? 'Crônicas Completas (C1) — Em curadoria'
                : 'Full Chronicles (C1) — In curation'
              : isPt
                ? 'Nenhuma história neste filtro'
                : 'No stories match this filter'}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-paper-muted">
            {tierFilter === 'tier-3'
              ? isPt
                ? 'As crônicas avançadas (800–1.100 palavras) estão sendo preparadas. Enquanto isso, explore as 6 histórias graduadas dos níveis A2 e B1–B2.'
                : 'Our long-form C1 chronicles (800–1,100 words) are currently being curated. Meanwhile, explore all 6 pilot stories across Tiers 1 and 2.'
              : isPt
                ? 'Limpe os filtros para ver todas as histórias disponíveis.'
                : 'Reset the filters to view all available stories.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setCountryFilter('ALL');
              setTierFilter('ALL');
            }}
            className="mt-4 rounded-md border border-paper-border bg-paper-bg px-4 py-2 text-xs font-medium text-paper-ink transition hover:border-paper-ink/40"
          >
            {isPt ? 'Mostrar todas as histórias' : 'Show all stories'}
          </button>
        </div>
      )}
    </div>
  );
}
