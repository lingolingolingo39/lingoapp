# ROADMAP — Build Plan

Small milestones. Finish, test on your phone, commit, then go on to the next one.
Each milestone has a **prompt** you can paste to your coding agent.

---

## Milestone 0: Accounts & tools (you, ~30 min)
- [ ] Install Node LTS, Git, and the **Expo Go** app on your phone
- [ ] Create a GitHub repo, then copy in `docs/`, `docs/legacy/` and `CLAUDE.md`
- [ ] Anthropic Console account + API key (needed only at Milestone 4)
- [ ] Cloudflare account, free plan (needed only at Milestone 4)

## Milestone 1: Project skeleton
**Done when:** the app opens in Expo Go with 5 empty tabs plus Settings.
> Prompt: *"Read CLAUDE.md and all files in docs/. Do Milestone 1: create the Expo + TypeScript + Expo Router project with the folder structure from TECH_SPEC, 5 bottom tabs and placeholder screens, ESLint/Prettier and Jest. Don't build features yet."*

## Milestone 2: Database + legacy import + counter ⭐
**Done when:** the Vocab tab shows all words with the **same counts as the Python script**, and Home shows **157 / 200**.
> Prompt: *"Do Milestone 2: implement the DATA_MODEL schema with expo-sqlite + Drizzle, write scripts/import-legacy.ts to build seed.json from docs/legacy, port the counter (src/core/counter.ts) with the Unicode boundary fix from TECH_SPEC, and add the acceptance test that compares counts with the # column. Load seed.json on first launch."*

## Milestone 3: Vocab, Notes & Home screens (offline)
**Done when:** you can browse words by category, open word details, read traps/grammar/etymology and search everything.
> Prompt: *"Do Milestone 3 following SCREENS.md sections 1, 4, 5 (without AI), 7. Include colour badges, filters, word detail with highlighted matches, and Markdown rendering."*

## Milestone 4: AI proxy + Write & Correct ⭐
**Done when:** you write a 4-language sentence on your phone, get the corrected result cards, tap Save, and the counts/progress update.
> Prompt: *"Do Milestone 4: create the Cloudflare Worker in proxy/ per TECH_SPEC (access code, secrets, rate limit) with the prompts from AI_PROMPTS.md tasks 1–2. Build the Write and Result screens per SCREENS.md 2–3, with Zod validation, stem checks and the update checklist. Saving must insert the sentence, apply ticked updates and recompute counts."*
- You: `npx wrangler secret put ANTHROPIC_API_KEY` and `ACCESS_CODE`, then deploy, then paste the URL into Settings.

## Milestone 5: Practice next + Ask
**Done when:** "Suggest a sentence" works, and Ask answers questions with "Add to notes".
> Prompt: *"Do Milestone 5: AI tasks suggest, ask and file_note from AI_PROMPTS.md, plus the Practice next and Ask screens from SCREENS.md 5 and 8."*

## Milestone 6: Review (memorize)
**Done when:** due cards show up daily, and flashcards and the quiz work offline.
> Prompt: *"Do Milestone 6: SM-2 in src/core/srs.ts with tests, card creation per (word, language), a Review screen with flashcards and a local 4-option quiz per SCREENS.md 6."*

## Milestone 7: Export, backup & settings
**Done when:** Markdown export looks like the legacy notes, and backup/restore round-trips.
> Prompt: *"Do Milestone 7: exportMd.ts reproducing the legacy layout (test against the legacy file), JSON backup/restore via the share sheet, and full Settings (languages editor, goals, AI connection test)."*

## Milestone 8: Real app on your phone
**Done when:** the app is installed from TestFlight (iPhone) or as an internal Play test (Android).
- Apple Developer Program (paid yearly) is needed for TestFlight. Google Play Console has a one-time fee. Check current prices.
> Prompt: *"Do Milestone 8: configure app.json (name, icon, splash), EAS Build profiles, and walk me through submitting to TestFlight / Play internal testing."*

---

## After v1 (pick any)
- 🔔 Daily reminder + home-screen widget (word of the day, progress)
- 🎙️ Voice input + text-to-speech per language
- ☁️ Optional sync (Supabase)
- ➕ Batch 2 languages (Settings → add language; the AI handles the rest)
- 📊 Stats: words per week, uses per word heatmap
- 👥 "Method packs" so friends can start with their own language set
