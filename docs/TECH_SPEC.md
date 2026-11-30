# TECH_SPEC — Architecture & Implementation

## Stack
| Layer | Choice | Why |
|---|---|---|
| App | **React Native + Expo** (TypeScript, Expo Router) | One codebase for iOS + Android; you can test instantly with Expo Go |
| UI | React Native Paper or Tamagui, plus `react-native-markdown-display` | Ready-made components; renders Markdown notes |
| Storage | `expo-sqlite` + **Drizzle ORM** | Offline, fast, typed |
| State | Zustand (UI state) + queries straight from SQLite | Simple |
| Validation | **Zod** | Checks the AI's JSON |
| AI backend | **Cloudflare Worker** (or Supabase Edge Function) → Claude API | Keeps the API key off the phone |
| Tests | Jest + fixtures from the legacy notes | The counter must match the Python script |
| Build | EAS Build → TestFlight / Play internal testing | Real app on your phone |

## Folder structure
```
app/                 # Expo Router screens: (tabs)/home, write, vocab, review, notes; ask, settings, word/[id]
src/db/              # drizzle schema, migrations, queries
src/core/counter.ts  # word counting (port of vocab_counter.py)
src/core/progress.ts # progress, low-frequency, mastered
src/core/srs.ts      # SM-2 spaced repetition
src/core/exportMd.ts # Markdown export in the legacy layout
src/ai/client.ts     # calls the proxy, Zod schemas for each task
src/ui/              # shared components (LanguageCard, CountBadge, ComparisonTable…)
scripts/import-legacy.ts   # builds seed.json from docs/legacy/*
proxy/               # Cloudflare Worker
docs/                # these .md files + legacy/
```

## Word counter — porting `vocab_counter.py` ⚠️
The logic is the same as the Python script:
```ts
for each word:
  count = sentences.filter(s =>
    langs.some(l => word.stems[l].some(re => re.test(s.corrected[l].toLowerCase())))
  ).length
```
**Important JavaScript differences:**
- In JS, `\b` is **ASCII-only**, even with the `u` flag, so it fails on Cyrillic and on `ʻ`.
  - Convert legacy stems when importing: replace `\b` with a Unicode-aware boundary.
  - Leading `\b` → `(?<![\p{L}\p{M}ʻʼ])`
  - Trailing `\b` → `(?![\p{L}\p{M}ʻʼ])`
  - Compile with flags `iu`.
- Lookbehind `(?<!…)` and Unicode property escapes `\p{L}` should work in Hermes (React Native's JS engine) in current Expo versions, but **verify both with an on-device test in Milestone 2**. If either fails, fall back to explicit character classes (e.g. `[a-zA-Zçğıöşüʻа-яёәғқңөұүһі]`).
- Lowercasing: use `toLocaleLowerCase('tr')` only for the Turkish column (İ → i, I → ı). Use plain `toLowerCase()` for the others.
- Recompute every count after a sentence or stem changes. There are only ~100 sentences × ~250 words, so this takes milliseconds.

**Acceptance test:** import the legacy files, run the counter, and every word's count must equal the `#` column in `turkic-mongolian-notes.md`. Progress must equal the header number.

## AI proxy (Cloudflare Worker)
- `POST /ai` with body `{ task, payload }` and header `x-access-code`
- The Worker:
  1. checks the access code (stored as a secret)
  2. picks the system prompt and the task instructions (from AI_PROMPTS.md)
  3. calls the Anthropic Messages API with `ANTHROPIC_API_KEY` (a secret)
  4. returns the JSON
- Add basic rate limiting (e.g. 60 requests/hour per code).
- The API key **never** goes into the app bundle or the git repo. Keep it in `wrangler secret put ANTHROPIC_API_KEY`.
- Costs: on a pay-as-you-go API, a few hundred calls a month should stay small. Check current pricing in the Anthropic docs.

## Offline behaviour
- Everything except AI works offline.
- With no network, Write can still save a sentence "uncorrected" and mark it as ⏳. Correct it later.

## SRS (Review)
- SM-2: on a rating of q ∈ {0 Again, 3 Hard, 4 Good, 5 Easy}, update ease, interval and due date.
- Cards are created per (word, language) the first time a word gets at least 1 use.
- The default daily limit is 20 new + all due.

## Security & privacy
- All data stays on the device. Only the text you send for correction goes to the proxy and the AI.
- The access code lives in `expo-secure-store`.
- The JSON backup is a file you control (share sheet → Files / Drive).

## Quality checklist
- TypeScript strict; ESLint + Prettier
- Unit tests: counter, progress, SRS, Markdown export, AI schemas
- Fixtures: the legacy notes plus 3 saved AI responses
- Manual test on a real phone at the end of every milestone
