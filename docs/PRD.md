# PRD — Product Requirements

## 1. Problem
Learning several related languages at once (🇹🇷 Turkish, 🇺🇿 Uzbek, 🇰🇿 Kazakh, 🇲🇳 Mongolian) works really well as **"one sentence, all languages, corrected side by side"**. In a chat, though:
- the notes file has to be updated and re-uploaded by hand
- vocabulary counts depend on a Python script
- there's no spaced review to actually **memorize** the 200 words
- it's hard to do quick sessions on a phone

## 2. Users
- **Primary:** the creator. A Korean native speaker who works in English, learning 4 languages, at 157 / 200 core words.
- **Secondary:** friends who want to copy the method with **their own** language sets and native language.

## 3. Goals
| Goal | Measure |
|---|---|
| Keep the study loop as fast as the chat | Sentence → corrected result in under 15 s |
| Finish 200 words | Progress ring on the home screen |
| Memorize: every word used 10× | Per-word use count plus review |
| Never lose data | Offline storage plus Markdown export |
| Reusable by others | Languages, native language and goals are settings, not code |

## 4. Core features (MVP)
### F1. Write & Correct ⭐
- One input box per active language (flag + name). Latin spelling is OK for Cyrillic languages.
- Any box can be left empty or set to "…", and the AI fills that language in.
- Optional English meaning (the AI guesses it if empty).
- Result: one card per language (✅/⚠️, corrected sentence, romanization for Cyrillic, 1–3 short reasons), a comparison table, a native-language analogy, and a fun fact / etymology.
- **Save** stores the sentence and applies the AI's suggested updates (new words, traps, grammar, etymology). Each suggestion can be unticked before saving.

### F2. Vocabulary & Progress
- Tabs: **Verbs · Adjectives · Nouns · Others**, each sorted by use count (highest first).
- Each word shows its forms in every language and its use count `#`.
- Colours: 0 = red, 1 = orange, 2–9 = yellow, 10+ = green ✅.
- Progress = number of core words (verbs + adjectives + nouns) with at least 1 use, out of the goal (200).
- Counts are recomputed automatically from the saved sentences (same logic as `vocab_counter.py`).

### F3. Low Frequency / Next
- "Practice next" lists words used 0–1 times, grouped by category.
- **Suggest a sentence**: the AI writes an English sentence that uses 4–6 of them (verbs and adjectives first), plus 1–2 hints.
- Tapping a suggestion opens Write & Correct with the English pre-filled.

### F4. Notes
- **Traps** (newest first), **Grammar patterns**, **Etymology**: searchable, editable Markdown.
- **Corrected sentences** list, searchable, with a filter for each word.

### F5. Ask (Q&A)
- A chat for questions ("why -lik?", "дем vs дәм?").
- Answers never change the notes automatically. Each answer has an **"Add to notes"** button that lets the AI file it under traps, grammar or etymology.

### F6. Review (memorize)
- Flashcards and multiple-choice quizzes made from your own words and sentences.
- Simple spaced repetition (SM-2 style), done per word per language.
- Card types: English → language X, language X → English, "fill the gap" in your own corrected sentence, and "which language is this?".

### F7. Import / Export
- Import the existing `turkic-mongolian-notes.md` + `vocab_counter.py` (one time).
- Export the full notes as Markdown in the same format, ready to share.
- Back up and restore all data as a JSON file.

## 5. Settings
- Active languages (code, name, flag, script, romanize yes/no). Supports adding **batch 2** later.
- Native language for the analogies (default: Korean) and the working language of explanations (default: English).
- Goal words (200) and target uses per word (10).
- AI endpoint URL plus an access code (for the proxy).

## 6. Out of scope for the MVP
- Accounts and cloud sync (export/import is enough at first)
- Audio, pronunciation and speech input (later)
- A social or sharing feed

## 7. Later ideas
- Home-screen widget: "Word of the day" plus progress
- Daily reminder notification
- Voice input and text-to-speech
- Optional cloud sync (Supabase)
- Streaks and stats charts (words per week, uses per word)
- Shareable "method pack" templates for other language groups

## 8. Success = done
- You can do the whole chat loop (write → correct → save → low frequency → next) in the app.
- The import shows **157 / 200** and the same counts as the Python script.
- Exported Markdown looks like today's notes file.
