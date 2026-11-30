import seed from '../../assets/seed.json';
import { countUses } from './counter';
import {
  buildItems,
  cardKey,
  categoryCounts,
  isEligible,
  MAX_EXAMPLES,
  overview,
  pickRoundCards,
  seededRng,
  shortForm,
  type CardRef,
  type ReviewItem,
  type ReviewLanguage,
  type ReviewSentence,
  type ReviewWord,
} from './session';
import type { Category } from './progress';
import { newCard, schedule, type CardState } from './srs';

const TODAY = '2026-12-01';
const languages: ReviewLanguage[] = seed.languages.map((l) => ({
  code: l.code,
  name: l.name,
  flag: l.flag,
}));
const sentences: ReviewSentence[] = seed.sentences.map((s) => ({
  id: s.id,
  english: s.english,
  entries: s.entries,
}));
const counts = countUses(
  seed.words.map((w) => ({
    key: w.key,
    stems: Object.fromEntries(Object.entries(w.forms).map(([l, f]) => [l, f.stems])),
  })),
  sentences.map((s) => s.entries),
);
const words: ReviewWord[] = seed.words.map((w) => ({
  id: w.id,
  key: w.key,
  category: w.category as ReviewWord['category'],
  useCount: counts[w.key],
  forms: w.forms,
}));

const allCards = (reps: number): CardRef[] => {
  const state: CardState = { ...newCard(TODAY), reps, intervalDays: reps * 3 };
  return words.flatMap((w) =>
    languages
      .filter((l) => isEligible(w, l.code))
      .map((l) => ({ wordId: w.id, lang: l.code, state, isNew: reps === 0 })),
  );
};

function validate(item: ReviewItem) {
  expect(item.reveal.forms.length).toBeGreaterThan(0);
  if (item.kind === 'choice' || item.kind === 'gap') {
    expect(item.options).toHaveLength(4);
    expect(new Set(item.options.map((o) => o.toLowerCase())).size).toBe(4);
    expect(item.answerIndex).toBeGreaterThanOrEqual(0);
  }
  if (item.kind === 'gap') {
    expect(item.textWithBlank.split('_____')).toHaveLength(2);
    expect(item.fullText.toLowerCase()).toContain(item.options[item.answerIndex]);
  }
  if (item.kind === 'language') {
    expect(item.options).toHaveLength(languages.length);
    expect(item.options[item.answerIndex].code).toBe(item.card.lang);
  }
  if (item.kind === 'flashcard') {
    expect(item.front).toBeTruthy();
    expect(item.back).toBeTruthy();
  }
}

describe.each([0, 1, 4])('buildItems at reps=%i', (reps) => {
  const items = buildItems({
    cards: allCards(reps),
    words,
    languages,
    sentences,
    rng: seededRng(`r${reps}`),
  });

  test('one valid item per card', () => {
    expect(items).toHaveLength(allCards(reps).length);
    items.forEach(validate);
  });

  test('quizzes are used (not everything falls back to flashcards)', () => {
    const quiz = items.filter((i) => i.kind !== 'flashcard').length;
    if (reps === 0) expect(quiz).toBe(0);
    else expect(quiz / items.length).toBeGreaterThan(0.6);
  });
});

test('fill-the-gap answer really is the word in the sentence', () => {
  const items = buildItems({
    cards: allCards(2),
    words,
    languages,
    sentences,
    rng: seededRng('gap'),
  });
  const gaps = items.filter((i) => i.kind === 'gap');
  expect(gaps.length).toBeGreaterThan(50);
  const g = gaps[0];
  if (g.kind === 'gap') {
    const rebuilt = g.textWithBlank.replace('_____', g.options[g.answerIndex]);
    expect(rebuilt.toLowerCase()).toBe(g.fullText.toLowerCase());
  }
});

test('building the whole deck is fast enough for a phone', () => {
  const t = Date.now();
  buildItems({ cards: allCards(3), words, languages, sentences, rng: seededRng('perf') });
  expect(Date.now() - t).toBeLessThan(3000);
});

describe('choosing a round', () => {
  const everything: Category[] = ['verb', 'adjective', 'noun', 'other'];
  const base = {
    words,
    languages,
    today: TODAY,
    size: 15,
    newQuota: 20,
    rng: seededRng('pick'),
    focus: everything,
  };

  test('only used words become cards; fresh start = all new, capped at the quota', () => {
    const states = new Map<string, CardState>();
    const o = overview({ ...base, states });
    expect(o.due).toBe(0);
    expect(o.newAvailable).toBe(20);
    const round = pickRoundCards({ ...base, states });
    expect(round).toHaveLength(15);
    expect(round.every((c) => c.isNew)).toBe(true);
    expect(round.every((c) => words.find((w) => w.id === c.wordId)!.useCount >= 1)).toBe(true);
  });

  test('due cards come before new ones, and not-yet-due cards are left alone', () => {
    const states = new Map<string, CardState>();
    const w = words.filter((x) => x.useCount >= 1);
    // 3 due cards, 1 card due tomorrow
    for (const [i, x] of w.slice(0, 4).entries()) {
      const s = schedule(newCard('2026-11-20'), 'good', '2026-11-20'); // due 2026-11-21
      states.set(cardKey(x.id, 'tr'), i < 3 ? s : { ...s, dueAt: '2026-12-02' });
    }
    const round = pickRoundCards({ ...base, states, size: 5, newQuota: 20 });
    expect(round.filter((c) => !c.isNew)).toHaveLength(3);
    expect(round.filter((c) => c.isNew)).toHaveLength(2);
    expect(round.some((c) => c.wordId === w[3].id && c.lang === 'tr')).toBe(false);
  });

  test('no new cards when the daily quota is used up', () => {
    const round = pickRoundCards({ ...base, states: new Map(), newQuota: 0 });
    expect(round).toHaveLength(0);
  });
});

test('shortForm drops extras and markdown', () => {
  expect(shortForm('almak · *buy* = satın almak')).toBe('almak');
  expect(shortForm('**yapmak**')).toBe('yapmak');
});

test('seededRng is repeatable', () => {
  const a = seededRng('x');
  const b = seededRng('x');
  expect([a(), a(), a()]).toEqual([b(), b(), b()]);
});

describe('study focus (part of speech)', () => {
  const base = {
    words,
    languages,
    today: TODAY,
    size: 500,
    newQuota: 500,
    rng: seededRng('focus'),
  };
  const states = new Map<string, CardState>();

  test('only the chosen parts of speech get cards', () => {
    const round = pickRoundCards({ ...base, states, focus: ['verb'] });
    const byId = new Map(words.map((w) => [w.id, w]));
    expect(round.length).toBeGreaterThan(0);
    expect(round.every((c) => byId.get(c.wordId)!.category === 'verb')).toBe(true);
    // 60 verbs × 4 languages = 240 cards instead of ~630 for everything
    expect(round).toHaveLength(240);
  });

  test('several parts of speech can be combined', () => {
    const round = pickRoundCards({ ...base, states, focus: ['verb', 'adjective'] });
    expect(round).toHaveLength((60 + 35) * 4);
  });

  test('overview follows the focus; categoryCounts ignores it', () => {
    expect(overview({ ...base, states, focus: ['adjective'] }).newAvailable).toBe(35 * 4);
    const counts = categoryCounts({ ...base, states });
    expect(counts.verb.words).toBe(60);
    expect(counts.verb.fresh).toBe(240);
    expect(counts.noun.words).toBe(62);
  });
});

describe('your sentences on the answer screen', () => {
  const items = buildItems({
    cards: allCards(2),
    words,
    languages,
    sentences,
    rng: seededRng('examples'),
  });

  test('at most 3 sentences, all distinct, each really containing the word', () => {
    for (const item of items) {
      const ex = item.reveal.examples;
      expect(ex.length).toBeLessThanOrEqual(MAX_EXAMPLES);
      expect(new Set(ex.map((e) => e.text)).size).toBe(ex.length);
      for (const e of ex) expect(e.ranges.length).toBeGreaterThan(0);
    }
  });

  test('a word used 3+ times shows 3 sentences; a word used once shows 1', () => {
    const byKey = (key: string) => words.find((w) => w.key === key)!;
    const itemFor = (key: string, lang: string) =>
      items.find((i) => i.card.wordId === byKey(key).id && i.card.lang === lang)!;
    expect(itemFor('do', 'tr').reveal.examples).toHaveLength(3); // used 19×
    const once = words.find(
      (w) => w.useCount === 1 && w.category === 'verb' && w.key !== 'where (from)',
    )!;
    expect(itemFor(once.key, 'tr').reveal.examples.length).toBeLessThanOrEqual(1);
  });

  test('a fill-the-gap question includes its own sentence among the examples', () => {
    const gaps = items.filter((i) => i.kind === 'gap');
    expect(gaps.length).toBeGreaterThan(20);
    for (const g of gaps) {
      if (g.kind === 'gap') expect(g.reveal.examples[0].text).toBe(g.fullText);
    }
  });
});
