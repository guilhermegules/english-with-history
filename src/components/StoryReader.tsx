import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ExternalLink,
  Languages,
  Pause,
  Play,
  Sparkles,
  Sun,
  Moon,
  Volume2,
} from 'lucide-react';
import {
  getReadStories,
  getSavedWords,
  getTheme,
  makeWordKey,
  saveStoryProgress,
  setTheme as persistTheme,
  STORAGE_KEYS,
  toggleSavedWord,
  toggleStoryRead,
  type CountryCode,
  type RegionTag,
  type ThemeMode,
} from '../lib/storage';

export interface StorySegment {
  id: string;
  start: number;
  end: number;
  en: string;
  pt: string;
}

export interface VocabEntry {
  term: string;
  ipa: string;
  region: RegionTag;
  pos: string;
  pt: string;
  definition: string;
}

export interface QuizItem {
  question: string;
  questionPt: string;
  answer: string;
  answerPt: string;
}

export interface ReferenceItem {
  title: string;
  source: string;
  url: string;
  kind: 'historical' | 'grammar' | 'dictionary';
  notePt: string;
  noteEn: string;
}

export interface NextStoryLink {
  href: string;
  title: string;
  country: CountryCode;
  cefr: string;
  era: string;
}

export interface StoryReaderProps {
  locale: 'pt-br' | 'en';
  storyId: string;
  slug: string;
  title: string;
  subtitle: string;
  country: CountryCode;
  tier: string;
  cefr: string;
  era: string;
  readingTime: number;
  accent: 'en-CA' | 'en-US' | 'en-GB';
  audioUrl: string;
  timestampsUrl: string;
  coverImage: string;
  svgIllustration: string;
  segments: StorySegment[];
  vocabulary: VocabEntry[];
  quiz: QuizItem[];
  references: ReferenceItem[];
  nextStory?: NextStoryLink | null;
}

const ACCENT_LABEL: Record<CountryCode, string> = {
  CA: 'EN-CA',
  US: 'EN-US',
  UK: 'EN-UK',
};

const COUNTRY_BADGE: Record<CountryCode, string> = {
  CA: 'border-country-ca/30 text-country-ca bg-country-ca/5',
  US: 'border-country-us/30 text-country-us bg-country-us/5',
  UK: 'border-country-uk/30 text-country-uk bg-country-uk/5',
};

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function StoryReader(props: StoryReaderProps) {
  const {
    locale,
    storyId,
    slug,
    title,
    subtitle,
    country,
    cefr,
    era,
    readingTime,
    accent,
    audioUrl,
    timestampsUrl,
    coverImage,
    vocabulary,
    quiz,
    references,
    nextStory,
  } = props;

  const isPt = locale === 'pt-br';

  const [segments, setSegments] = useState<StorySegment[]>(props.segments);
  const [theme, setThemeState] = useState<ThemeMode>('paper');
  const [showInterlinear, setShowInterlinear] = useState(false);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);

  // Audio / TTS state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioMode, setAudioMode] = useState<'mp3' | 'tts'>('tts');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const ttsPlayingRef = useRef(false);

  // Vocabulary popover & saved state
  const [activeVocab, setActiveVocab] = useState<VocabEntry | null>(null);
  const vocabPinnedRef = useRef(false);
  const vocabCloseTimerRef = useRef<number | null>(null);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [isRead, setIsRead] = useState(false);
  const [openQuiz, setOpenQuiz] = useState<Record<number, boolean>>({});

  function clearVocabCloseTimer() {
    if (vocabCloseTimerRef.current !== null) {
      window.clearTimeout(vocabCloseTimerRef.current);
      vocabCloseTimerRef.current = null;
    }
  }

  function openVocab(entry: VocabEntry, pin: boolean) {
    clearVocabCloseTimer();
    if (pin) {
      vocabPinnedRef.current = true;
    }
    setActiveVocab(entry);
  }

  function closeVocab() {
    clearVocabCloseTimer();
    vocabPinnedRef.current = false;
    setActiveVocab(null);
  }

  function scheduleVocabClose() {
    if (vocabPinnedRef.current) return;
    clearVocabCloseTimer();
    vocabCloseTimerRef.current = window.setTimeout(() => {
      vocabCloseTimerRef.current = null;
      if (!vocabPinnedRef.current) {
        setActiveVocab(null);
      }
    }, 450);
  }

  const totalDuration = useMemo(() => {
    if (segments.length === 0) return 0;
    return segments[segments.length - 1].end;
  }, [segments]);

  // Sync theme with document data-theme attribute (e.g. header ThemeToggle) and cross-tab storage
  useEffect(() => {
    const syncTheme = () => {
      const attr = document.documentElement.getAttribute('data-theme');
      if (attr === 'paper' || attr === 'sepia' || attr === 'dark') {
        setThemeState(attr);
      } else {
        setThemeState(getTheme());
      }
    };

    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.THEME) {
        const next = getTheme();
        setThemeState(next);
        document.documentElement.setAttribute('data-theme', next);
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      observer.disconnect();
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Close vocabulary popover on Escape
  useEffect(() => {
    if (!activeVocab) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeVocab();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeVocab]);

  // Hydrate persisted state & probe generated audio/timestamps
  useEffect(() => {
    const saved = getSavedWords();
    setSavedKeys(new Set(saved.map((w) => makeWordKey(w.country, w.term))));
    setIsRead(getReadStories().includes(storyId));

    let cancelled = false;
    (async () => {
      try {
        const tsRes = await fetch(timestampsUrl);
        if (!cancelled && tsRes.ok) {
          const cues = (await tsRes.json()) as Array<{ id: string; start: number; end: number }>;
          setSegments((prev) =>
            prev.map((seg, idx) => {
              const cue = cues.find((c) => c.id === seg.id) ?? cues[idx];
              return cue ? { ...seg, start: cue.start, end: cue.end } : seg;
            }),
          );
        }
      } catch {
        // Use seed timestamps
      }

      try {
        const audioRes = await fetch(audioUrl, { method: 'HEAD' });
        if (!cancelled && audioRes.ok) {
          setAudioMode('mp3');
        }
      } catch {
        // Stay on Web Speech API fallback
      }
    })();

    return () => {
      cancelled = true;
      clearVocabCloseTimer();
      stopSpeech();
    };
  }, [audioUrl, timestampsUrl, storyId]);

  function stopSpeech() {
    ttsPlayingRef.current = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakFromIndex(index: number, rate: number) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (index < 0 || index >= segments.length) {
      ttsPlayingRef.current = false;
      setIsPlaying(false);
      return;
    }

    window.speechSynthesis.cancel();
    ttsPlayingRef.current = true;
    setIsPlaying(true);

    const seg = segments[index];
    setActiveIndex(index);
    setCurrentTime(seg.start);
    saveStoryProgress(storyId, index);

    const utterance = new SpeechSynthesisUtterance(seg.en);
    utterance.lang = accent;
    utterance.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === accent.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => {
      if (!ttsPlayingRef.current) return;
      if (index + 1 < segments.length) {
        speakFromIndex(index + 1, rate);
      } else {
        ttsPlayingRef.current = false;
        setIsPlaying(false);
        setCurrentTime(totalDuration);
      }
    };

    utterance.onerror = () => {
      ttsPlayingRef.current = false;
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
  }

  function handlePlayPause() {
    if (audioMode === 'mp3' && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.playbackRate = playbackRate;
        void audioRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    if (isPlaying) {
      stopSpeech();
      setIsPlaying(false);
    } else {
      const startIdx = activeIndex >= 0 && activeIndex < segments.length ? activeIndex : 0;
      speakFromIndex(startIdx, playbackRate);
    }
  }

  function handleSeekSegment(index: number) {
    const seg = segments[index];
    if (!seg) return;
    setActiveIndex(index);
    setCurrentTime(seg.start);
    saveStoryProgress(storyId, index);

    if (audioMode === 'mp3' && audioRef.current) {
      audioRef.current.currentTime = seg.start;
      audioRef.current.playbackRate = playbackRate;
      void audioRef.current.play();
      setIsPlaying(true);
    } else {
      speakFromIndex(index, playbackRate);
    }
  }

  function handleScrub(value: number) {
    setCurrentTime(value);
    const idx = segments.findIndex((s) => value >= s.start && value < s.end);
    const targetIdx = idx >= 0 ? idx : Math.max(0, segments.length - 1);
    setActiveIndex(targetIdx);

    if (audioMode === 'mp3' && audioRef.current) {
      audioRef.current.currentTime = value;
    } else if (isPlaying) {
      speakFromIndex(targetIdx, playbackRate);
    }
  }

  function handleSpeedChange(rate: number) {
    setPlaybackRate(rate);
    if (audioMode === 'mp3' && audioRef.current) {
      audioRef.current.playbackRate = rate;
    } else if (isPlaying && activeIndex >= 0) {
      speakFromIndex(activeIndex, rate);
    }
  }

  function handleThemeChange(next: ThemeMode) {
    setThemeState(next);
    persistTheme(next);
  }

  function handleToggleSaveWord(entry: VocabEntry) {
    const result = toggleSavedWord({
      ...entry,
      storySlug: slug,
      storyTitle: title,
      country,
    });
    setSavedKeys(new Set(result.list.map((w) => makeWordKey(w.country, w.term))));
  }

  function handleToggleRead() {
    setIsRead(toggleStoryRead(storyId));
  }

  // Render segment text with inline annotated vocabulary spans
  const vocabRegex = useMemo(() => {
    if (vocabulary.length === 0) return null;
    const sorted = [...vocabulary].sort((a, b) => b.term.length - a.term.length);
    const pattern = sorted.map((v) => escapeRegExp(v.term)).join('|');
    return new RegExp(`\\b(${pattern})\\b`, 'gi');
  }, [vocabulary]);

  function renderAnnotatedText(text: string) {
    if (!showAnnotations || !vocabRegex) return text;

    const parts = text.split(vocabRegex);
    return parts.map((part, i) => {
      const match = vocabulary.find((v) => v.term.toLowerCase() === part.toLowerCase());
      if (!match) return <React.Fragment key={i}>{part}</React.Fragment>;
      return (
        <button
          key={i}
          type="button"
          className="vocab-term inline font-serif text-inherit"
          onMouseEnter={() => openVocab(match, false)}
          onMouseLeave={scheduleVocabClose}
          onFocus={() => openVocab(match, false)}
          onClick={(e) => {
            e.stopPropagation();
            openVocab(match, true);
          }}
        >
          {part}
        </button>
      );
    });
  }

  return (
    <div className="pb-24">
      {audioMode === 'mp3' && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime;
            setCurrentTime(t);
            const idx = segments.findIndex((s) => t >= s.start && t < s.end);
            if (idx >= 0) setActiveIndex(idx);
          }}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* Sticky Minimalist Control Bar */}
      <div className="sticky top-0 z-30 border-b border-paper-border bg-paper-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          {/* Left: Audio controls */}
          <div className="flex flex-1 items-center gap-3 min-w-[260px]">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${COUNTRY_BADGE[country]}`}
            >
              {ACCENT_LABEL[country]}
            </span>

            <button
              type="button"
              onClick={handlePlayPause}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-paper-border bg-paper-surface text-paper-ink transition hover:border-paper-ink/40"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
            </button>

            <div className="flex flex-1 items-center gap-2">
              <span className="w-9 text-right text-xs tabular-nums text-paper-muted">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(totalDuration, 1)}
                step={0.1}
                value={Math.min(currentTime, totalDuration)}
                onChange={(e) => handleScrub(Number(e.target.value))}
                aria-label="Audio progress"
                className="h-1 flex-1 cursor-pointer accent-stone-700"
              />
              <span className="w-9 text-xs tabular-nums text-paper-muted">
                {formatTime(totalDuration)}
              </span>
            </div>

            <div className="hidden sm:flex items-center rounded-md border border-paper-border bg-paper-surface p-0.5 text-xs">
              {[0.8, 1.0, 1.2].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleSpeedChange(r)}
                  className={`rounded px-1.5 py-0.5 transition ${
                    playbackRate === r
                      ? 'bg-paper-bg font-semibold text-paper-ink shadow-sm'
                      : 'text-paper-muted hover:text-paper-ink'
                  }`}
                >
                  {r.toFixed(1)}x
                </button>
              ))}
            </div>
          </div>

          {/* Right: Toggles & Theme */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowInterlinear((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                showInterlinear
                  ? 'border-paper-ink bg-paper-ink text-paper-bg'
                  : 'border-paper-border bg-paper-surface text-paper-muted hover:text-paper-ink'
              }`}
              title={isPt ? 'Tradução Linha a Linha' : 'Interlinear Translation'}
            >
              <Languages className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{isPt ? 'Tradução' : 'Interlinear'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAnnotations((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                showAnnotations
                  ? 'border-paper-ink bg-paper-ink text-paper-bg'
                  : 'border-paper-border bg-paper-surface text-paper-muted hover:text-paper-ink'
              }`}
              title={isPt ? 'Notas de Vocabulário' : 'Vocabulary Notes'}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{isPt ? 'Notas' : 'Notes'}</span>
            </button>

            <div className="flex items-center rounded-md border border-paper-border bg-paper-surface p-0.5">
              {(
                [
                  { id: 'paper', label: 'Paper', icon: Sun },
                  { id: 'sepia', label: 'Sepia', icon: BookOpen },
                  { id: 'dark', label: 'Dark', icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleThemeChange(id)}
                  aria-label={label}
                  title={label}
                  className={`rounded p-1.5 transition ${
                    theme === id
                      ? 'bg-paper-bg text-paper-ink shadow-sm'
                      : 'text-paper-muted hover:text-paper-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {audioMode === 'tts' && (
          <div className="border-t border-paper-border/60 bg-paper-surface/60 px-4 py-1 text-center text-[11px] text-paper-muted">
            <Volume2 className="mr-1 inline h-3 w-3" />
            {isPt
              ? 'Modo de leitura por voz do navegador (Web Speech API). Clique em qualquer frase para ouvir.'
              : 'Browser voice synthesis mode (Web Speech API). Click any sentence to listen.'}
          </div>
        )}
      </div>

      {/* Editorial Story Header */}
      <article className="mx-auto max-w-reading px-5 pt-12">
        <header className="mb-12 text-center">
          <figure className="mx-auto mb-8 max-w-[540px] overflow-hidden rounded-2xl border border-paper-border bg-[#FAF9F6] p-2.5 shadow-sm">
            <img
              src={coverImage}
              alt={title}
              className="aspect-[3/2] w-full rounded-xl object-cover"
            />
          </figure>
          <div className="mx-auto max-w-[58ch] rounded-xl bg-paper-bg px-2 pt-1">
            <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-xs font-medium uppercase tracking-widest text-paper-muted">
              <span>{era}</span>
              <span aria-hidden="true">·</span>
              <span>CEFR {cefr}</span>
              <span aria-hidden="true">·</span>
              <span>
                {readingTime} {isPt ? 'min de leitura' : 'min read'}
              </span>
            </div>
            <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-paper-ink sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 font-serif text-lg italic leading-relaxed text-paper-muted">
              {subtitle}
            </p>
          </div>
        </header>

        {/* Synchronized Reading Body */}
        <div className="space-y-5 font-serif text-[19px] leading-[1.85] text-paper-ink">
          {segments.map((seg, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={seg.id}
                onClick={() => handleSeekSegment(idx)}
                className={`cursor-pointer rounded-md px-3 py-2 -mx-3 transition-colors ${
                  isActive ? 'bg-paper-highlight' : 'hover:bg-paper-surface/60'
                }`}
              >
                <p>{renderAnnotatedText(seg.en)}</p>
                {showInterlinear && (
                  <p className="mt-2 font-sans text-sm leading-relaxed text-paper-muted">
                    {seg.pt}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* End-of-Story Reflection & Self-Check */}
        <section className="mt-16 border-t border-paper-border pt-10">
          <h2 className="font-serif text-2xl font-medium text-paper-ink">
            {isPt ? 'Reflexão e Compreensão' : 'Reflection & Check'}
          </h2>
          <p className="mt-1 text-sm text-paper-muted">
            {isPt
              ? 'Verifique seu entendimento no seu próprio ritmo — sem cronômetro, sem pontuação.'
              : 'Check your comprehension at your own pace — no timers, no scores.'}
          </p>

          <div className="mt-6 space-y-3">
            {quiz.map((item, idx) => {
              const isOpen = !!openQuiz[idx];
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-paper-border bg-paper-surface/60 p-4"
                >
                  <button
                    type="button"
                    onClick={() => setOpenQuiz((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className="flex w-full items-start justify-between gap-3 text-left"
                  >
                    <div>
                      <p className="font-serif text-base font-medium text-paper-ink">
                        {idx + 1}. {item.question}
                      </p>
                      {isPt && (
                        <p className="mt-0.5 text-xs text-paper-muted">{item.questionPt}</p>
                      )}
                    </div>
                    <ChevronDown
                      className={`mt-1 h-4 w-4 shrink-0 text-paper-muted transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="mt-3 border-t border-paper-border pt-3 text-sm">
                      <p className="font-serif text-paper-ink">{item.answer}</p>
                      {isPt && <p className="mt-1 text-xs text-paper-muted">{item.answerPt}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleToggleRead}
              className={`inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition ${
                isRead
                  ? 'border-emerald-700/40 bg-emerald-700/10 text-emerald-800 dark:text-emerald-300'
                  : 'border-paper-border bg-paper-surface text-paper-ink hover:border-paper-ink/40'
              }`}
            >
              <Check className="h-4 w-4" />
              {isRead
                ? isPt
                  ? 'História lida'
                  : 'Marked as read'
                : isPt
                  ? 'Marcar história como lida'
                  : 'Mark story as read'}
            </button>

            {nextStory && (
              <a
                href={nextStory.href}
                className="group flex min-w-[260px] max-w-md flex-1 items-center justify-between gap-3 rounded-lg border border-paper-border bg-paper-surface/70 px-4 py-3 text-left transition hover:border-paper-ink/40 hover:bg-paper-surface"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-paper-muted">
                    {isPt ? 'Próxima História Recomendada →' : 'Next Recommended Story →'}
                  </p>
                  <p className="mt-0.5 truncate font-serif text-base font-medium text-paper-ink group-hover:underline">
                    {nextStory.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-paper-muted">
                    <span
                      className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${COUNTRY_BADGE[nextStory.country]}`}
                    >
                      {ACCENT_LABEL[nextStory.country]}
                    </span>
                    <span>·</span>
                    <span>CEFR {nextStory.cefr}</span>
                    <span>·</span>
                    <span>{nextStory.era}</span>
                  </div>
                </div>
              </a>
            )}
          </div>
        </section>

        {/* Story & Grammar References */}
        {references.length > 0 && (
          <section className="mt-14 border-t border-paper-border pt-10">
            <h2 className="font-serif text-2xl font-medium text-paper-ink">
              {isPt ? 'Referências Históricas e Gramaticais' : 'Historical & Grammar References'}
            </h2>
            <p className="mt-1 text-sm text-paper-muted">
              {isPt
                ? 'Fontes confiáveis para aprofundar o contexto histórico e as estruturas de inglês desta leitura.'
                : 'Authoritative sources to explore the historical background and grammar points in this story.'}
            </p>
            <ul className="mt-5 space-y-3">
              {references.map((ref, idx) => {
                const badgeLabel =
                  ref.kind === 'historical'
                    ? isPt
                      ? 'História'
                      : 'History'
                    : ref.kind === 'grammar'
                      ? isPt
                        ? 'Gramática'
                        : 'Grammar'
                      : isPt
                        ? 'Uso & Léxico'
                        : 'Usage';
                return (
                  <li
                    key={idx}
                    className="rounded-lg border border-paper-border bg-paper-surface/50 p-4 transition hover:border-paper-ink/30"
                  >
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded border border-paper-border bg-paper-bg px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-paper-muted">
                            {badgeLabel}
                          </span>
                          <span className="text-xs text-paper-muted">{ref.source}</span>
                        </div>
                        <p className="mt-1.5 font-serif text-base font-medium text-paper-ink group-hover:underline">
                          {ref.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-paper-muted">
                          {isPt ? ref.notePt : ref.noteEn}
                        </p>
                      </div>
                      <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-paper-muted group-hover:text-paper-ink" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </article>

      {/* English Furigana Floating Vocabulary Card */}
      {activeVocab && (
        <div
          role="dialog"
          aria-label={activeVocab.term}
          onMouseEnter={clearVocabCloseTimer}
          onMouseLeave={scheduleVocabClose}
          className="fixed bottom-5 right-5 z-40 w-[min(360px,calc(100vw-2.5rem))] rounded-xl border border-paper-border bg-paper-bg p-5 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-xl font-medium text-paper-ink">
                  {activeVocab.term}
                </h3>
                <span className="rounded border border-paper-border bg-paper-surface px-1.5 py-0.5 text-[11px] font-medium text-paper-muted">
                  [{activeVocab.region}]
                </span>
              </div>
              <p className="mt-0.5 text-xs text-paper-muted">
                {activeVocab.ipa} · <span className="italic">{activeVocab.pos}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={closeVocab}
              className="text-xs text-paper-muted hover:text-paper-ink"
              aria-label="Close vocabulary note"
            >
              ✕
            </button>
          </div>

          <p className="mt-3 text-sm font-medium text-paper-ink">{activeVocab.pt}</p>
          <p className="mt-1 text-xs leading-relaxed text-paper-muted">{activeVocab.definition}</p>

          <div className="mt-4 flex items-center justify-between border-t border-paper-border pt-3">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                  const u = new SpeechSynthesisUtterance(activeVocab.term);
                  u.lang = accent;
                  window.speechSynthesis.speak(u);
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs text-paper-muted hover:text-paper-ink"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {isPt ? 'Ouvir pronúncia' : 'Pronounce'}
            </button>

            <button
              type="button"
              onClick={() => handleToggleSaveWord(activeVocab)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                savedKeys.has(makeWordKey(country, activeVocab.term))
                  ? 'border-paper-ink bg-paper-ink text-paper-bg'
                  : 'border-paper-border bg-paper-surface text-paper-ink hover:border-paper-ink/40'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              {savedKeys.has(makeWordKey(country, activeVocab.term))
                ? isPt
                  ? 'Salva'
                  : 'Saved'
                : isPt
                  ? 'Salvar palavra'
                  : 'Save Word'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
