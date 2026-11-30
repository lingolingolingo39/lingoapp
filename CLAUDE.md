# CLAUDE.md — Instructions for the coding agent

You are building **PolyGlot Steppe**, a React Native (Expo, TypeScript) app for the multi-language sentence study method.

## Read first
1. `docs/README.md` (overview)
2. `docs/PRD.md` (what to build)
3. `docs/ROADMAP.md` (do **only** the milestone the user names)
4. Then, as needed: `docs/SCREENS.md`, `docs/DATA_MODEL.md`, `docs/AI_PROMPTS.md`, `docs/TECH_SPEC.md`
5. `docs/legacy/` holds the user's real study data (notes + Python counter). **Never modify these files.**

## Rules
- Work one milestone at a time. At the end, list what was done, how to test it on the phone (Expo Go), and anything left open.
- TypeScript strict. No `any` without a comment explaining why.
- **Never** put an API key in the app, the repo or a log. AI calls only go through `proxy/`.
- The word counter must match `docs/legacy/vocab_counter.py` results exactly. Keep the acceptance test green.
- JS `\b` doesn't work for Cyrillic or `ʻ`. Use the Unicode boundaries described in TECH_SPEC.
- Turkish lowercase uses `toLocaleLowerCase('tr')`, only for the `tr` column.
- Validate every AI response with Zod. Never trust the AI's JSON blindly.
- Keep the UI mobile-first: large tap targets, works in dark mode, no tiny text.
- Prefer small, well-named files. Add tests for logic in `src/core/`.
- Ask the user before adding a paid service, a new major dependency, or changing the data model.

## Commands (once set up)
- `npx expo start`: run the app (scan the QR code with Expo Go)
- `npm test`: unit tests
- `npm run import-legacy`: rebuild `assets/seed.json` from `docs/legacy/`
- `cd proxy && npx wrangler dev` / `npx wrangler deploy`: the AI proxy

## Definition of done (every milestone)
- [ ] Builds and runs on a real phone through Expo Go
- [ ] Tests pass
- [ ] No secrets committed
- [ ] Short summary given to the user in plain language (they are learning, not a professional developer)
