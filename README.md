# Quiet Reading Room *(Sala de Leitura Tranquila)*

A calm, editorial reading room for learning English through short historical stories from **Canada**, the **United States**, and the **United Kingdom** — with regional accents, synchronized sentence-level audio, inline Portuguese translations, and local vocabulary study.

---

## Philosophy & the Owl Mascot

Most language apps compete for attention with streaks, countdown timers, leaderboards, and pop-up reminders. **Quiet Reading Room** takes the opposite approach.

Guided by our quiet owl mascot, the site is designed like a late-evening desk lamp and an open book:

- **Zero gamification noise** — no streaks, no points, no accounts, and no notifications.
- **Read at your own pace** — toggle sentence-by-sentence Portuguese translations on or off whenever you need support, and keep your eyes on the story.
- **Learn regional English naturally** — hear and compare Canadian (`en-CA`), American (`en-US`), and British (`en-GB`) phrasing, spelling, and pronunciation in context.
- **Private by default** — saved words, reading progress, and theme preferences live solely in your browser's `localStorage`.

---

## Tech Stack

- **[Astro 5](https://astro.build/)** — static-first pages with bilingual routes (`/pt-br/` and `/en/`) and typed **Content Collections** (`src/content/config.ts`) for MDX stories.
- **[React 19 Islands](https://react.dev/)** — interactive reading room (`StoryReader.tsx`) and theme toggle (`ThemeToggle.tsx`) hydrated only where needed.
- **[Tailwind CSS](https://tailwindcss.com/)** — warm paper-and-ink editorial typography with light and dark reading themes.
- **Browser `localStorage`** — zero-backend persistence for saved vocabulary, read stories, and theme preference.
- **[Vitest](https://vitest.dev/)** — unit tests for storage helpers and story utilities.
- **Python + `edge-tts`** *(optional)* — offline pipeline to pre-generate regional MP3 narration and synced segment timestamps.

---

## Project Structure

```text
.
├── src/
│   ├── components/          # React islands (StoryReader.tsx, ThemeToggle.tsx)
│   ├── content/
│   │   ├── config.ts        # Zod schema for MDX story collections
│   │   └── stories/         # Regional stories organized by country (ca/, us/, uk/)
│   ├── layouts/             # Shared BaseLayout.astro
│   ├── lib/                 # i18n copy, localStorage helpers, story utilities
│   ├── pages/               # Bilingual Astro routes (/pt-br and /en)
│   └── styles/              # Global editorial theme tokens & typography
├── public/
│   ├── audio/               # Generated regional MP3s and JSON timestamp maps
│   └── images/              # Owl mascot artwork and static assets
├── scripts/
│   ├── generate-audio.py    # Regional Edge TTS narration & timestamp generator
│   └── requirements.txt     # Python dependencies for audio generation
├── tests/                   # Vitest unit tests
└── notes/                   # Personal English study notes & exercises (see notes/README.md)
```

Looking for the personal English study archive (writing tasks, grammar exercises, and B2 test prep)? See [`notes/README.md`](notes/README.md).

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- **Python** 3.10+ *(only needed if you want to generate regional MP3 narration locally)*

### Install & Run Locally

```bash
# Install JavaScript dependencies
npm install

# Start the local Astro dev server
npm run dev
```

### Test & Build

```bash
# Run unit tests (Vitest)
npm test

# Type-check and build the static site
npm run build
```

---

## Generating Regional Audio

Each story in `src/content/stories/<country>/<slug>.mdx` declares an `accent` (`en-CA`, `en-US`, or `en-GB`) and a list of `segments`. The script `scripts/generate-audio.py` synthesizes high-quality regional neural narration using Microsoft Edge TTS and writes aligned segment timestamps so sentence highlighting stays locked to the audio.

### Regional Voice Map

| Accent | Region | Edge TTS Neural Voice |
| :--- | :--- | :--- |
| `en-CA` | Canada | `en-CA-LiamNeural` |
| `en-US` | United States | `en-US-GuyNeural` |
| `en-GB` | United Kingdom | `en-GB-SoniaNeural` |

### 1. Install Python Dependencies

```bash
pip install -r scripts/requirements.txt
```

### 2. Validate Stories with `--dry-run`

Inspect all discovered stories, validate segment structure, and preview voice/output mappings without making network requests:

```bash
python scripts/generate-audio.py --dry-run
```

### 3. Generate Audio for a Single Story

```bash
python scripts/generate-audio.py --story ca/maple-leaf-and-beaver
```

### 4. Generate Audio for All Stories

```bash
python scripts/generate-audio.py
```

Generated files are written to:

- `public/audio/<country>/<slug>.mp3` — concatenated regional narration
- `public/audio/<country>/<slug>.json` — synced segment cue timings (`[{"id": "seg-1", "start": 0.0, "end": 7.4}, ...]`)

> **Web Speech API Fallback:** If pre-generated MP3 files are not yet present in `public/audio/`, the `StoryReader` automatically falls back to the browser's built-in **Web Speech API** (`speechSynthesis`) using the story's configured regional accent (`en-CA`, `en-US`, or `en-GB`), so every story remains playable out of the box.
