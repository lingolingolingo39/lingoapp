import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs from 'sql.js';

import seed from '../../assets/seed.json';
import { buildSeed, type Seed } from '../core/legacyParse';
import { migrate, seedIfEmpty } from './init';
import { applyImport, getUndoInfo, planImport, undoLastImport } from './importMerge';
import { listNotes, listReviewStates, listSentences, listWords, saveReviewState } from './queries';
import * as schema from './schema';
import type { Db, RawSql } from './types';

const legacy = (f: string) => readFileSync(join(__dirname, '../../docs/legacy', f), 'utf8');
const NOTES = legacy('turkic-mongolian-notes.md');
const PY = legacy('vocab_counter.py');

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => {
  SQL = await initSqlJs();
});

function freshDb(): Db {
  const sqlite = new SQL.Database();
  const raw: RawSql = {
    exec: (sql) => void sqlite.exec(sql),
    getUserVersion: () => Number(sqlite.exec('PRAGMA user_version')[0].values[0][0]),
    setUserVersion: (v) => void sqlite.exec(`PRAGMA user_version = ${v}`),
  };
  const db = drizzle(sqlite, { schema }) as unknown as Db;
  migrate(raw);
  seedIfEmpty(db, seed as Seed);
  return db;
}

// A new version of the files, as if you had practised a new sentence with a new word in chat.
const NEW_ROW =
  '| I swim in the lake | Gölde yüzüyorum | Koʻlda suzaman | Көлде жүземін | Нуурт сэлж байна |';
const NEW_WORD_ROW = '| swim | yüzmek | suzmoq | жүзу | сэлэх | 1 |';
const addSentence = (md: string) =>
  md.replace('\n\n---\n\n## 2. Vocabulary', `\n${NEW_ROW}\n\n---\n\n## 2. Vocabulary`);
const addWord = (md: string) =>
  md.replace('### Adjectives (35)', `${NEW_WORD_ROW}\n\n### Adjectives (35)`);
const NEW_NOTES = addWord(addSentence(NOTES));
const NEW_PY = PY.replace(
  '\n}\n',
  '\n    "swim": ([r"\\byüz(üyor|mek)"], [r"\\bsuz"], [r"\\bжүз"], [r"\\bсэл(ж|эх)"]),\n}\n',
);
// A careless stem that also matches other words' sentences.
const BROAD_PY = PY.replace('\n}\n', '\n    "swim": (["yüz"], ["suz"], ["жүз"], ["сэл"]),\n}\n');

test('the test files really contain the additions', () => {
  expect(NEW_NOTES).toContain('I swim in the lake');
  expect(NEW_NOTES).toContain('| swim |');
  expect(NEW_PY).toContain('"swim"');
});

describe('importing the same files again', () => {
  test('changes nothing and reports no mismatches', () => {
    const db = freshDb();
    const plan = planImport(db, buildSeed(NOTES, PY));
    expect(plan.newSentences).toEqual([]);
    expect(plan.newWords).toEqual([]);
    expect(plan.missingWords).toEqual([]);
    expect(plan.missingSentences).toEqual([]);
    expect(plan.updatedSentences).toBe(0);
    expect(plan.updatedWords).toBe(0);
    expect(plan.progressBefore).toBe(157);
    expect(plan.progressAfter).toBe(157);
    expect(plan.countMismatches).toEqual([]);
  });
});

describe('importing an updated version', () => {
  test('adds the new sentence and word, and progress goes up', () => {
    const db = freshDb();
    const plan = planImport(db, buildSeed(NEW_NOTES, NEW_PY));
    expect(plan.newSentences).toEqual(['I swim in the lake']);
    expect(plan.newWords).toEqual([{ key: 'swim', category: 'verb' }]);
    expect(plan.progressAfter).toBe(158);
    expect(plan.countMismatches).toEqual([]);

    applyImport(db, plan);
    const words = listWords(db);
    expect(words).toHaveLength(214);
    expect(words.find((w) => w.key === 'swim')?.useCount).toBe(1);
    expect(listSentences(db)).toHaveLength(92);
    expect(listSentences(db)[0].english).toBe('I swim in the lake'); // newest first
  });

  test('a too-broad stem is flagged: its count disagrees with the # in your file', () => {
    const db = freshDb();
    const plan = planImport(db, buildSeed(NEW_NOTES, BROAD_PY));
    expect(plan.countMismatches).toEqual([{ key: 'swim', app: 6, file: 1 }]);
  });

  test('review progress is never touched', () => {
    const db = freshDb();
    const hand = listWords(db).find((w) => w.key === 'hand')!;
    saveReviewState(db, hand.id, 'uz', {
      ease: 2.1,
      intervalDays: 9,
      reps: 4,
      lapses: 1,
      dueAt: '2026-12-09',
    });
    const before = [...listReviewStates(db).entries()];

    applyImport(db, planImport(db, buildSeed(NEW_NOTES, NEW_PY)));
    expect([...listReviewStates(db).entries()]).toEqual(before);
    // and the word keeps its id, so the card still belongs to it
    expect(listWords(db).find((w) => w.key === 'hand')?.id).toBe(hand.id);
  });

  test('importing twice in a row does not duplicate anything', () => {
    const db = freshDb();
    applyImport(db, planImport(db, buildSeed(NEW_NOTES, NEW_PY)));
    const second = planImport(db, buildSeed(NEW_NOTES, NEW_PY));
    expect(second.newSentences).toEqual([]);
    expect(second.newWords).toEqual([]);
    applyImport(db, second);
    expect(listSentences(db)).toHaveLength(92);
    expect(listWords(db)).toHaveLength(214);
  });

  test('notes are replaced with the file contents', () => {
    const db = freshDb();
    const edited = NEW_NOTES.replace(
      '### ⚠️ Traps\n',
      '### ⚠️ Traps\n- **brand new trap** for testing\n',
    );
    applyImport(db, planImport(db, buildSeed(edited, NEW_PY)));
    const traps = listNotes(db).filter((n) => n.kind === 'trap');
    expect(traps[0].bodyMd).toContain('brand new trap');
    expect(traps).toHaveLength(220);
  });
});

describe('without the stems file', () => {
  test('new words have no stems yet, existing words keep theirs', () => {
    const db = freshDb();
    const plan = planImport(db, buildSeed(NEW_NOTES)); // no vocab_counter.py
    expect(plan.newWordsWithoutStems).toEqual(['swim']);
    expect(plan.progressAfter).toBe(157); // the new word cannot be counted yet
    expect(plan.countMismatches).toEqual([]); // words without stems are not compared
    applyImport(db, plan);
    const words = listWords(db);
    expect(words.find((w) => w.key === 'swim')?.useCount).toBe(0);
    expect(words.find((w) => w.key === 'do')?.useCount).toBe(19); // old stems still work
  });
});

describe('words or sentences missing from the file', () => {
  const withoutHand = NOTES.split('\n')
    .filter((l) => !l.startsWith('| hand |'))
    .join('\n');

  test('are kept by default and reported', () => {
    const db = freshDb();
    const plan = planImport(db, buildSeed(withoutHand, PY));
    expect(plan.missingWords).toEqual(['hand']);
    applyImport(db, plan);
    expect(listWords(db).some((w) => w.key === 'hand')).toBe(true);
  });

  test('can be removed on request, together with their review cards', () => {
    const db = freshDb();
    const hand = listWords(db).find((w) => w.key === 'hand')!;
    saveReviewState(db, hand.id, 'tr', {
      ease: 2.5,
      intervalDays: 1,
      reps: 1,
      lapses: 0,
      dueAt: '2026-12-02',
    });
    const plan = planImport(db, buildSeed(withoutHand, PY), { removeMissing: true });
    expect(plan.progressAfter).toBe(156);
    applyImport(db, plan);
    expect(listWords(db).some((w) => w.key === 'hand')).toBe(false);
    expect(listReviewStates(db).size).toBe(0);
  });

  test('a renamed word shows up as one missing and one new', () => {
    const db = freshDb();
    const renamed = NOTES.replace('| hand |', '| hand (body part) |');
    const plan = planImport(db, buildSeed(renamed, PY));
    expect(plan.missingWords).toEqual(['hand']);
    expect(plan.newWords.map((w) => w.key)).toEqual(['hand (body part)']);
  });
});

describe('undo', () => {
  test('restores the content from before the import and keeps review progress', () => {
    const db = freshDb();
    expect(getUndoInfo(db)).toBeNull();
    applyImport(db, planImport(db, buildSeed(NEW_NOTES, NEW_PY)));
    expect(getUndoInfo(db)).not.toBeNull();
    const first = listWords(db).find((w) => w.key === 'do')!;
    saveReviewState(db, first.id, 'tr', {
      ease: 2.5,
      intervalDays: 3,
      reps: 2,
      lapses: 0,
      dueAt: '2026-12-05',
    });

    expect(undoLastImport(db)).toBe(true);
    expect(listWords(db)).toHaveLength(213);
    expect(listSentences(db)).toHaveLength(91);
    expect(listWords(db).filter((w) => w.category !== 'other' && w.useCount >= 1)).toHaveLength(
      157,
    );
    expect(listReviewStates(db).size).toBe(1);
    expect(getUndoInfo(db)).toBeNull();
    expect(undoLastImport(db)).toBe(false);
  });
});

test('garbage input produces an empty seed (the screen refuses it)', () => {
  const s = buildSeed('hello', PY);
  expect(s.sentences).toHaveLength(0);
  expect(s.words).toHaveLength(0);
});
