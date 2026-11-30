/**
 * Builds assets/seed.json from docs/legacy/* (run: npm run import-legacy).
 * Runs on your computer at build time, never on the phone. Does not modify the legacy files.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { pythonStemToJs } from '../src/core/stems';

export const LANGS = ['tr', 'uz', 'kz', 'mn'] as const;
type Lang = (typeof LANGS)[number];
type Category = 'verb' | 'adjective' | 'noun' | 'other';

export interface SeedWord {
  id: string;
  key: string;
  category: Category;
  legacyCount: number | null;
  forms: Record<Lang, { display: string; stems: string[] }>;
}
export interface SeedSentence {
  id: string;
  english: string;
  entries: Record<Lang, string>;
}
export interface SeedNote {
  id: string;
  kind: 'trap' | 'grammar' | 'etymology';
  title: string | null;
  bodyMd: string;
}
export interface Seed {
  version: 1;
  languages: {
    code: Lang;
    name: string;
    flag: string;
    script: 'latin' | 'cyrillic';
    romanize: boolean;
  }[];
  sentences: SeedSentence[];
  words: SeedWord[];
  notes: SeedNote[];
  legacyProgress: number | null;
}

/** Stable UUID-shaped id from content, so re-running the import gives identical ids. */
function stableId(...parts: string[]): string {
  const h = createHash('sha1').update(parts.join('\u0000')).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Mirrors `cells()` in vocab_counter.py. */
const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

// ---------- vocab_counter.py: STEMS = { "key": ([tr], [uz], [kz], [mn]), ... } ----------

/** Reads a Python string literal (r"..", "..", r'..', '..') starting at i. */
function readString(src: string, i: number): { value: string; end: number } {
  let j = i;
  if (src[j] === 'r') j++;
  const quote = src[j];
  if (quote !== '"' && quote !== "'") throw new Error(`Bad string at ${src.slice(i, i + 20)}`);
  j++;
  let value = '';
  while (src[j] !== quote) {
    if (j >= src.length) throw new Error('Unterminated string');
    value += src[j++];
  }
  return { value, end: j + 1 };
}

function parseStemLists(body: string): string[][] {
  const lists: string[][] = [];
  let i = 0;
  while (i < body.length) {
    if (body[i] === '[') {
      const list: string[] = [];
      i++;
      while (body[i] !== ']') {
        if (body[i] === 'r' || body[i] === '"' || body[i] === "'") {
          const { value, end } = readString(body, i);
          list.push(value);
          i = end;
        } else i++;
      }
      lists.push(list);
    }
    i++;
  }
  return lists;
}

export function parseStems(py: string): Map<string, string[][]> {
  const out = new Map<string, string[][]>();
  const start = py.indexOf('STEMS = {');
  const end = py.indexOf('\n}\n', start);
  for (const line of py.slice(start, end).split('\n')) {
    const m = line.match(/^\s+(?:"([^"]*)"|'([^']*)'):\s*\((.*)\),\s*$/);
    if (!m) continue;
    const key = m[1] ?? m[2];
    const lists = parseStemLists(m[3]);
    if (lists.length !== 4)
      throw new Error(`Expected 4 stem lists for "${key}", got ${lists.length}`);
    out.set(key, lists);
  }
  return out;
}

// ---------- notes.md ----------

const CATEGORY_BY_HEADING: [RegExp, Category][] = [
  [/^### Verbs/, 'verb'],
  [/^### Adjectives/, 'adjective'],
  [/^### Nouns/, 'noun'],
  [/^### Others/, 'other'],
];

export function buildSeed(notesMd: string, counterPy: string): Seed {
  const stems = parseStems(counterPy);
  const lines = notesMd.split('\n');

  // 1. sentences (same rules as the Python script)
  const sentences: SeedSentence[] = [];
  let inS1 = false;
  for (const l of lines) {
    if (l.startsWith('## 1.')) {
      inS1 = true;
      continue;
    }
    if (inS1 && l.startsWith('## ')) break;
    if (inS1 && l.startsWith('| ') && !l.startsWith('| English') && !l.startsWith('|---')) {
      const c = cells(l);
      if (c.length >= 5) {
        sentences.push({
          id: stableId('sentence', String(sentences.length), c[0]),
          english: c[0],
          entries: { tr: c[1], uz: c[2], kz: c[3], mn: c[4] },
        });
      }
    }
  }

  // 2. words
  const words: SeedWord[] = [];
  let inS2 = false;
  let category: Category = 'other';
  for (const l of lines) {
    if (l.startsWith('## 2.')) inS2 = true;
    else if (inS2 && l.startsWith('### ⚠️')) inS2 = false;
    if (!inS2) continue;
    const heading = CATEGORY_BY_HEADING.find(([re]) => re.test(l));
    if (heading) category = heading[1];
    if (!l.startsWith('|')) continue;
    const c = cells(l);
    if (c[0] === '' && l.includes('🇹🇷')) continue; // header
    if (/^-+$/.test(c[0])) continue; // separator
    const legacyKey = c[0];
    const lists = stems.get(legacyKey); // stems are looked up by the legacy key
    // The data model needs unique keys. The legacy notes list "help" twice (verb + noun),
    // so a repeated key gets its category appended, e.g. "help (noun)".
    const key = words.some((w) => w.key === legacyKey) ? `${legacyKey} (${category})` : legacyKey;
    const legacy = Number.parseInt(c[5] ?? '', 10);
    const forms = {} as SeedWord['forms'];
    LANGS.forEach((lang, i) => {
      forms[lang] = { display: c[i + 1] ?? '', stems: (lists?.[i] ?? []).map(pythonStemToJs) };
    });
    words.push({
      id: stableId('word', key),
      key,
      category,
      legacyCount: Number.isNaN(legacy) ? null : legacy,
      forms,
    });
  }

  // 3. traps / grammar / etymology
  const notes: SeedNote[] = [];
  const section = (startRe: RegExp, stopRe: RegExp): string[] => {
    const from = lines.findIndex((l) => startRe.test(l));
    if (from < 0) return [];
    let to = lines.length;
    for (let i = from + 1; i < lines.length; i++) {
      if (stopRe.test(lines[i])) {
        to = i;
        break;
      }
    }
    return lines.slice(from + 1, to);
  };

  section(/^### ⚠️ Traps/, /^(---|## )/)
    .filter((l) => l.startsWith('- '))
    .forEach((l, i) =>
      notes.push({
        id: stableId('trap', String(i), l),
        kind: 'trap',
        title: null,
        bodyMd: l.slice(2),
      }),
    );

  const grammar = section(/^## 3\./, /^## 4\./);
  let cur: { title: string; body: string[] } | null = null;
  const flushGrammar = () => {
    if (!cur) return;
    const body = cur.body
      .join('\n')
      .replace(/\n+---\s*$/, '')
      .trim();
    notes.push({
      id: stableId('grammar', cur.title),
      kind: 'grammar',
      title: cur.title,
      bodyMd: body,
    });
    cur = null;
  };
  for (const l of grammar) {
    const h = l.match(/^### (.+)$/);
    if (h) {
      flushGrammar();
      cur = { title: h[1].trim(), body: [] };
    } else if (cur) cur.body.push(l);
  }
  flushGrammar();

  section(/^## 4\./, /^## /)
    .filter((l) => l.startsWith('- '))
    .forEach((l, i) =>
      notes.push({
        id: stableId('etymology', String(i), l),
        kind: 'etymology',
        title: null,
        bodyMd: l.slice(2),
      }),
    );

  const header = notesMd.match(/progress:\s*(\d+)\s*\/\s*\d+/);

  return {
    version: 1,
    languages: [
      { code: 'tr', name: 'Turkish', flag: '🇹🇷', script: 'latin', romanize: false },
      { code: 'uz', name: 'Uzbek', flag: '🇺🇿', script: 'latin', romanize: false },
      { code: 'kz', name: 'Kazakh', flag: '🇰🇿', script: 'cyrillic', romanize: true },
      { code: 'mn', name: 'Mongolian', flag: '🇲🇳', script: 'cyrillic', romanize: true },
    ],
    sentences,
    words,
    notes,
    legacyProgress: header ? Number.parseInt(header[1], 10) : null,
  };
}

if (require.main === module) {
  const root = join(__dirname, '..');
  const notes = readFileSync(join(root, 'docs/legacy/turkic-mongolian-notes.md'), 'utf8');
  const py = readFileSync(join(root, 'docs/legacy/vocab_counter.py'), 'utf8');
  const seed = buildSeed(notes, py);
  writeFileSync(join(root, 'assets/seed.json'), JSON.stringify(seed) + '\n');
  const missing = seed.words.filter((w) => w.legacyCount === null || w.forms.tr.stems.length === 0);
  console.log(
    `seed.json: ${seed.sentences.length} sentences, ${seed.words.length} words, ${seed.notes.length} notes`,
  );
  if (missing.length)
    console.log('Words without stems/count:', missing.map((w) => w.key).join(', '));
}
