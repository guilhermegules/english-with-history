import type { SavedWord } from './storage';

export const VOCAB_CSV_HEADERS = [
  'term',
  'ipa',
  'region',
  'country',
  'pos',
  'pt',
  'definition',
  'storyTitle',
  'savedAt',
] as const;

function escapeCsvField(value: string): string {
  const normalized = String(value ?? '');
  if (/[",\r\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function exportVocabToCsv(words: SavedWord[]): string {
  const headerLine = VOCAB_CSV_HEADERS.join(',');
  if (words.length === 0) {
    return headerLine;
  }

  const rows = words.map((word) =>
    [
      word.term,
      word.ipa,
      word.region,
      word.country,
      word.pos,
      word.pt,
      word.definition,
      word.storyTitle,
      word.savedAt,
    ]
      .map(escapeCsvField)
      .join(','),
  );

  return [headerLine, ...rows].join('\r\n');
}

export function exportVocabToJson(words: SavedWord[]): string {
  return JSON.stringify(words, null, 2);
}
