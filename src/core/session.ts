import { lowerFor } from './counter';
import { compileMatcher, type Range } from './matching';
import type { Category } from './progress';
import { isDue, newCard, type CardState } from './srs';

// ---------- inputs ----------

export interface ReviewLanguage {
  code: string;
  name: string;
  flag: string;
}
export interface ReviewWord {
  id: string;
  key: string;
  category: Category;
  useCount: number;
  forms: Record<string, { display: string; stems: string[] }>;
}
export interface ReviewSentence {
  id: string;
  english: string;
  entries: Record<string, string>;
}

/** One flashcard = one word in one language. */
export interface CardRef {
  wordId: string;
  lang: string;
  state: CardState;
  isNew: boolean;
}

export type Rng = () => number;

/** Small seeded random generator, so "today's cards" stay the same when you reopen the app. */
export function seededRng(seed: string): Rng {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- outputs ----------

export interface Example {
  english: string;
  text: string;
  ranges: Range[];
}

/** Shown after answering: the word in every language, plus one of your own sentences. */
export interface Reveal {
  key: string;
  forms: { flag: string; name: string; text: string }[];
  /** Up to MAX_EXAMPLES of your own sentences that use the word (all of them if fewer). */
  examples: Example[];
}

export const MAX_EXAMPLES = 3;

interface Base {
  id: string;
  card: CardRef;
  reveal: Reveal;
}

export interface FlashcardItem extends Base {
  kind: 'flashcard';
  /** 'toLang': English → the language. 'toEnglish': the language → English. */
  direction: 'toLang' | 'toEnglish';
  lang: ReviewLanguage;
  front: string;
  back: string;
}
export interface ChoiceItem extends Base {
  kind: 'choice';
  question: string;
  prompt: string;
  options: string[];
  answerIndex: number;
}
export interface GapItem extends Base {
  kind: 'gap';
  lang: ReviewLanguage;
  english: string;
  /** The sentence with "_____" where the word was. */
  textWithBlank: string;
  fullText: string;
  options: string[];
  answerIndex: number;
}
export interface LanguageItem extends Base {
  kind: 'language';
  prompt: string;
  options: ReviewLanguage[];
  answerIndex: number;
}
export type ReviewItem = FlashcardItem | ChoiceItem | GapItem | LanguageItem;

// ---------- helpers ----------

const stripMd = (s: string) => s.replace(/[*_`]/g, '');

/** "yapmak · *buy* = satın almak" → "yapmak": the short form used for answer options. */
export function shortForm(display: string): string {
  return stripMd(display.split(' · ')[0]).trim();
}

const BLANK = '_____';
const norm = (s: string) => s.trim().toLowerCase();

/** A word is card-worthy once you have used it, and only for languages where it has a form. */
export const isEligible = (w: ReviewWord, lang: string) =>
  w.useCount >= 1 && !!w.forms[lang]?.display.trim();

// ---------- choosing which cards go into a round ----------

export interface PickInput {
  words: ReviewWord[];
  languages: ReviewLanguage[];
  /** Saved card states, keyed `${wordId}|${lang}`. */
  states: Map<string, CardState>;
  today: string;
  newQuota: number;
  size: number;
  rng: Rng;
  /** Only words of these parts of speech get cards in this round. */
  focus: Category[];
}

export const cardKey = (wordId: string, lang: string) => `${wordId}|${lang}`;

export interface Overview {
  due: number;
  newAvailable: number;
}

/** Counts for the Review tab. */
export function overview(input: Omit<PickInput, 'size' | 'rng'>): Overview {
  let due = 0;
  let fresh = 0;
  for (const w of input.words) {
    if (!input.focus.includes(w.category)) continue;
    for (const l of input.languages) {
      if (!isEligible(w, l.code)) continue;
      const st = input.states.get(cardKey(w.id, l.code));
      if (!st) fresh++;
      else if (isDue(st, input.today)) due++;
    }
  }
  return { due, newAvailable: Math.min(fresh, input.newQuota) };
}

export interface CategoryCounts {
  /** Words you have used (they become cards). */
  words: number;
  due: number;
  fresh: number;
}

/** Per part of speech, for the "what do you want to study" list. Ignores the focus. */
export function categoryCounts(
  input: Pick<PickInput, 'words' | 'languages' | 'states' | 'today'>,
): Record<Category, CategoryCounts> {
  const out: Record<Category, CategoryCounts> = {
    verb: { words: 0, due: 0, fresh: 0 },
    adjective: { words: 0, due: 0, fresh: 0 },
    noun: { words: 0, due: 0, fresh: 0 },
    other: { words: 0, due: 0, fresh: 0 },
  };
  for (const w of input.words) {
    if (w.useCount < 1) continue;
    out[w.category].words++;
    for (const l of input.languages) {
      if (!isEligible(w, l.code)) continue;
      const st = input.states.get(cardKey(w.id, l.code));
      if (!st) out[w.category].fresh++;
      else if (isDue(st, input.today)) out[w.category].due++;
    }
  }
  return out;
}

/** Due cards first (oldest due first), then new cards up to the daily quota; shuffled together. */
export function pickRoundCards(input: PickInput): CardRef[] {
  const dueCards: CardRef[] = [];
  const freshCards: CardRef[] = [];
  for (const w of input.words) {
    if (!input.focus.includes(w.category)) continue;
    for (const l of input.languages) {
      if (!isEligible(w, l.code)) continue;
      const st = input.states.get(cardKey(w.id, l.code));
      if (!st)
        freshCards.push({ wordId: w.id, lang: l.code, state: newCard(input.today), isNew: true });
      else if (isDue(st, input.today))
        dueCards.push({ wordId: w.id, lang: l.code, state: st, isNew: false });
    }
  }
  dueCards.sort((a, b) => a.state.dueAt.localeCompare(b.state.dueAt));
  const chosen = dueCards.slice(0, input.size);
  const room = input.size - chosen.length;
  if (room > 0) {
    const fresh = shuffle(freshCards, input.rng).slice(0, Math.min(room, input.newQuota));
    chosen.push(...fresh);
  }
  return shuffle(chosen, input.rng);
}

// ---------- turning cards into questions ----------

interface Context {
  words: ReviewWord[];
  byId: Map<string, ReviewWord>;
  languages: ReviewLanguage[];
  langByCode: Map<string, ReviewLanguage>;
  sentences: ReviewSentence[];
  rng: Rng;
  matchers: Map<string, (text: string) => Range[]>;
  fragments: Map<string, { wordId: string; text: string }[]>;
}

function matcherFor(ctx: Context, w: ReviewWord, lang: string) {
  const k = cardKey(w.id, lang);
  let m = ctx.matchers.get(k);
  if (!m) {
    m = compileMatcher(lang, w.forms[lang]?.stems ?? []);
    ctx.matchers.set(k, m);
  }
  return m;
}

/** Sentences of yours that contain the word in this language, with the match positions. */
function examplesFor(ctx: Context, w: ReviewWord, lang: string) {
  const match = matcherFor(ctx, w, lang);
  const out: { sentence: ReviewSentence; text: string; ranges: Range[] }[] = [];
  for (const s of ctx.sentences) {
    const text = s.entries[lang];
    if (!text) continue;
    const ranges = match(text);
    if (ranges.length > 0) out.push({ sentence: s, text, ranges });
  }
  return out;
}

type Found = { sentence: ReviewSentence; text: string; ranges: Range[] };

/** `first` (e.g. the sentence used in a fill-the-gap question) always comes first. */
function buildReveal(ctx: Context, w: ReviewWord, lang: string, first?: Found): Reveal {
  const rest = shuffle(
    examplesFor(ctx, w, lang).filter((e) => e.sentence.id !== first?.sentence.id),
    ctx.rng,
  );
  const chosen = (first ? [first, ...rest] : rest).slice(0, MAX_EXAMPLES);
  return {
    key: w.key,
    forms: ctx.languages
      .filter((l) => w.forms[l.code]?.display.trim())
      .map((l) => ({ flag: l.flag, name: l.name, text: stripMd(w.forms[l.code].display) })),
    examples: chosen.map((e) => ({ english: e.sentence.english, text: e.text, ranges: e.ranges })),
  };
}

/** Other words' matched fragments in this language: realistic wrong answers for fill-the-gap. */
function fragmentPool(ctx: Context, lang: string) {
  let pool = ctx.fragments.get(lang);
  if (pool) return pool;
  pool = [];
  for (const w of ctx.words) {
    if (!w.forms[lang]) continue;
    const match = matcherFor(ctx, w, lang);
    for (const s of ctx.sentences) {
      const text = s.entries[lang];
      if (!text) continue;
      for (const [a, b] of match(text)) {
        const frag = text.slice(a, b).trim();
        if (frag.length >= 2 && frag.length <= 24)
          pool.push({ wordId: w.id, text: lowerFor(lang, frag) });
      }
    }
  }
  ctx.fragments.set(lang, pool);
  return pool;
}

/** Options = the right answer + 3 distractors, shuffled. Returns null if there are too few. */
function withDistractors(
  answer: string,
  candidates: string[],
  rng: Rng,
): { options: string[]; answerIndex: number } | null {
  const seen = new Set([norm(answer)]);
  const distractors: string[] = [];
  for (const c of shuffle(candidates, rng)) {
    if (seen.has(norm(c)) || !c.trim()) continue;
    seen.add(norm(c));
    distractors.push(c);
    if (distractors.length === 3) break;
  }
  if (distractors.length < 3) return null;
  const options = shuffle([answer, ...distractors], rng);
  return { options, answerIndex: options.indexOf(answer) };
}

function flashcard(
  ctx: Context,
  card: CardRef,
  w: ReviewWord,
  dir: 'toLang' | 'toEnglish',
): FlashcardItem {
  const lang = ctx.langByCode.get(card.lang)!;
  const display = stripMd(w.forms[card.lang].display);
  return {
    kind: 'flashcard',
    id: `${card.wordId}:${card.lang}:flash:${dir}`,
    card,
    reveal: buildReveal(ctx, w, card.lang),
    direction: dir,
    lang,
    front: dir === 'toLang' ? w.key : display,
    back: dir === 'toLang' ? display : w.key,
  };
}

function choice(
  ctx: Context,
  card: CardRef,
  w: ReviewWord,
  dir: 'toLang' | 'toEnglish',
): ChoiceItem | null {
  const lang = ctx.langByCode.get(card.lang)!;
  const same = ctx.words.filter((o) => o.id !== w.id && o.forms[card.lang]?.display.trim());
  const sameCat = same.filter((o) => o.category === w.category);
  const source = sameCat.length >= 6 ? sameCat : same;
  const target = shortForm(w.forms[card.lang].display);
  const built =
    dir === 'toLang'
      ? withDistractors(
          target,
          source.map((o) => shortForm(o.forms[card.lang].display)),
          ctx.rng,
        )
      : withDistractors(
          w.key,
          source.map((o) => o.key),
          ctx.rng,
        );
  if (!built) return null;
  return {
    kind: 'choice',
    id: `${card.wordId}:${card.lang}:choice:${dir}`,
    card,
    reveal: buildReveal(ctx, w, card.lang),
    question:
      dir === 'toLang'
        ? `How do you say this in ${lang.flag} ${lang.name}?`
        : `What does this ${lang.flag} word mean?`,
    prompt: dir === 'toLang' ? w.key : target,
    ...built,
  };
}

function gap(ctx: Context, card: CardRef, w: ReviewWord): GapItem | null {
  const lang = ctx.langByCode.get(card.lang)!;
  const ex = examplesFor(ctx, w, card.lang);
  if (ex.length === 0) return null;
  const chosen = ex[Math.floor(ctx.rng() * ex.length)];
  const [a, b] = chosen.ranges[0];
  const fragment = chosen.text.slice(a, b).trim();
  if (fragment.length < 2 || fragment.length > 24) return null;
  const answer = lowerFor(card.lang, fragment);
  const pool = fragmentPool(ctx, card.lang)
    .filter((f) => f.wordId !== w.id)
    .map((f) => f.text);
  const built = withDistractors(answer, pool, ctx.rng);
  if (!built) return null;
  return {
    kind: 'gap',
    id: `${card.wordId}:${card.lang}:gap`,
    card,
    reveal: buildReveal(ctx, w, card.lang, chosen),
    lang,
    english: chosen.sentence.english,
    textWithBlank: chosen.text.slice(0, a) + BLANK + chosen.text.slice(b),
    fullText: chosen.text,
    ...built,
  };
}

function languageQuiz(ctx: Context, card: CardRef, w: ReviewWord): LanguageItem | null {
  const text = shortForm(w.forms[card.lang].display);
  // Only fair if no other language writes the word the same way.
  const clash = ctx.languages.some(
    (l) =>
      l.code !== card.lang &&
      w.forms[l.code] &&
      norm(shortForm(w.forms[l.code].display)) === norm(text),
  );
  if (clash || ctx.languages.length < 2) return null;
  const options = shuffle(ctx.languages, ctx.rng);
  return {
    kind: 'language',
    id: `${card.wordId}:${card.lang}:language`,
    card,
    reveal: buildReveal(ctx, w, card.lang),
    prompt: text,
    options,
    answerIndex: options.findIndex((l) => l.code === card.lang),
  };
}

type Kind =
  'flash-toLang' | 'flash-toEnglish' | 'choice-toLang' | 'choice-toEnglish' | 'gap' | 'language';

/** Easy question types for fresh cards, harder ones as a card matures. */
function kindWeights(reps: number): [Kind, number][] {
  if (reps <= 2)
    return [
      ['choice-toLang', 4],
      ['choice-toEnglish', 2],
      ['gap', 3],
      ['flash-toLang', 1],
    ];
  return [
    ['gap', 3],
    ['choice-toEnglish', 2],
    ['language', 2],
    ['flash-toEnglish', 2],
    ['choice-toLang', 2],
  ];
}

function pickKind(reps: number, rng: Rng): Kind {
  const weights = kindWeights(reps);
  let r = rng() * weights.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of weights) {
    r -= w;
    if (r <= 0) return k;
  }
  return weights[0][0];
}

export interface BuildInput {
  cards: CardRef[];
  words: ReviewWord[];
  languages: ReviewLanguage[];
  sentences: ReviewSentence[];
  rng: Rng;
}

/**
 * New cards are introduced as a flashcard (you see the answer and rate it).
 * Older cards get quizzed; any quiz that cannot be built falls back to a flashcard.
 */
export function buildItems(input: BuildInput): ReviewItem[] {
  const ctx: Context = {
    words: input.words,
    byId: new Map(input.words.map((w) => [w.id, w])),
    languages: input.languages,
    langByCode: new Map(input.languages.map((l) => [l.code, l])),
    sentences: input.sentences,
    rng: input.rng,
    matchers: new Map(),
    fragments: new Map(),
  };
  const items: ReviewItem[] = [];
  for (const card of input.cards) {
    const w = ctx.byId.get(card.wordId);
    if (!w || !w.forms[card.lang]) continue;
    let item: ReviewItem | null = null;
    if (card.isNew) {
      item = flashcard(ctx, card, w, 'toLang');
    } else {
      switch (pickKind(card.state.reps, input.rng)) {
        case 'choice-toLang':
          item = choice(ctx, card, w, 'toLang');
          break;
        case 'choice-toEnglish':
          item = choice(ctx, card, w, 'toEnglish');
          break;
        case 'gap':
          item = gap(ctx, card, w);
          break;
        case 'language':
          item = languageQuiz(ctx, card, w);
          break;
        case 'flash-toEnglish':
          item = flashcard(ctx, card, w, 'toEnglish');
          break;
        case 'flash-toLang':
          item = flashcard(ctx, card, w, 'toLang');
          break;
      }
      item ??= flashcard(ctx, card, w, card.state.reps > 2 ? 'toEnglish' : 'toLang');
    }
    items.push(item);
  }
  return items;
}
