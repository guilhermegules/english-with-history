import { describe, expect, it } from 'vitest';
import type { SavedWord } from '../src/lib/storage';
import { exportVocabToCsv, exportVocabToJson } from '../src/lib/vocabExport';

const EXPECTED_HEADER = 'term,ipa,region,country,pos,pt,definition,storyTitle,savedAt';

describe('vocabExport.ts', () => {
  it('returns only the CSV header and empty JSON array for an empty word list', () => {
    // Arrange
    const words: SavedWord[] = [];

    // Act
    const csv = exportVocabToCsv(words);
    const json = exportVocabToJson(words);

    // Assert
    expect(csv).toBe(EXPECTED_HEADER);
    expect(json).toBe('[]');
  });

  it('exports standard saved words to RFC-4180 CSV rows in the expected column order', () => {
    // Arrange
    const words: SavedWord[] = [
      {
        term: 'pelts',
        ipa: '/pelts/',
        region: 'CA',
        country: 'CA',
        pos: 'noun',
        pt: 'peles',
        definition: 'Untreated animal skins with fur.',
        storySlug: 'maple-leaf-and-beaver',
        storyTitle: 'The Story of the Maple Leaf and the Beaver',
        savedAt: '2026-01-10T12:00:00.000Z',
      },
      {
        term: 'charter',
        ipa: '/ˈtʃɑːtə/',
        region: 'UK',
        country: 'UK',
        pos: 'noun',
        pt: 'carta régia',
        definition: 'A written grant of rights.',
        storySlug: 'magna-carta',
        storyTitle: 'Runnymede and the Great Charter',
        savedAt: '2026-01-11T09:30:00.000Z',
      },
    ];

    // Act
    const csv = exportVocabToCsv(words);
    const lines = csv.split('\r\n');

    // Assert
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(EXPECTED_HEADER);
    expect(lines[1]).toBe(
      'pelts,/pelts/,CA,CA,noun,peles,Untreated animal skins with fur.,The Story of the Maple Leaf and the Beaver,2026-01-10T12:00:00.000Z',
    );
    expect(lines[2]).toBe(
      'charter,/ˈtʃɑːtə/,UK,UK,noun,carta régia,A written grant of rights.,Runnymede and the Great Charter,2026-01-11T09:30:00.000Z',
    );
  });

  it('escapes commas, double quotes, and newlines in CSV fields according to RFC-4180', () => {
    // Arrange
    const words: SavedWord[] = [
      {
        term: 'ballot, "secret"',
        ipa: '/ˈbælət/',
        region: 'US',
        country: 'US',
        pos: 'noun',
        pt: 'voto secreto, cédula',
        definition: 'A system of voting in writing.\nUsed in "free" elections.',
        storySlug: 'civic-foundations',
        storyTitle: 'Civic Foundations: Voting, Rights & Law',
        savedAt: '2026-02-01T15:45:00.000Z',
      },
    ];

    // Act
    const csv = exportVocabToCsv(words);

    // Assert
    const expectedRow = [
      '"ballot, ""secret"""',
      '/ˈbælət/',
      'US',
      'US',
      'noun',
      '"voto secreto, cédula"',
      '"A system of voting in writing.\nUsed in ""free"" elections."',
      '"Civic Foundations: Voting, Rights & Law"',
      '2026-02-01T15:45:00.000Z',
    ].join(',');
    expect(csv).toBe(`${EXPECTED_HEADER}\r\n${expectedRow}`);
  });

  it('exports pretty-printed JSON that round-trips identically via JSON.parse', () => {
    // Arrange
    const words: SavedWord[] = [
      {
        term: 'federation',
        ipa: '/ˌfedəˈreɪʃən/',
        region: 'ALL',
        country: 'ALL',
        pos: 'noun',
        pt: 'federação',
        definition: 'A union of self-governing states or provinces under a central government.',
        storySlug: 'civic-foundations',
        storyTitle: 'Civic Foundations',
        savedAt: '2026-03-05T18:20:00.000Z',
      },
    ];

    // Act
    const json = exportVocabToJson(words);
    const parsed = JSON.parse(json) as SavedWord[];

    // Assert
    expect(json).toBe(JSON.stringify(words, null, 2));
    expect(parsed).toEqual(words);
  });
});
