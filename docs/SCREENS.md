# SCREENS — UI & Navigation

Mobile-first, one hand, short sessions. Bottom tab bar with 5 tabs:

`🏠 Home · ✍️ Write · 📚 Vocab · 🧠 Review · 📝 Notes`
(**Ask** and **Settings** open from the Home header.)

---

## 1. 🏠 Home
```
┌─────────────────────────────┐
│ PolyGlot Steppe     💬  ⚙️  │
│                             │
│      ◯  157 / 200           │  ← progress ring (core words used ≥1)
│   Verbs 60 · Adj 35 · N 62  │
│                             │
│ 🎯 Mastered (10+): 4        │
│ 🔻 Used only once: 73        │
│                             │
│ [ ✍️ Write a sentence ]      │
│ [ 💡 Suggest next sentence ] │
│ [ 🧠 Review 12 due cards ]   │
│                             │
│ Last sentence:              │
│ "In this world, there is…"  │
└─────────────────────────────┘
```

## 2. ✍️ Write
- An English field at the top (optional, with "AI will guess" as placeholder text).
- One field per active language, each with its flag. A long-press menu offers "Leave for AI (…)".
- A banner shows "Suggested: use *try, understand, book*" if the screen was opened from a suggestion.
- Button: **Correct ✨** (disabled until at least one language field is filled).
- Keep drafts if the app is closed.

## 3. ✅ Result (after Correct)
Scrollable cards, in this order:
1. One **card per language**: flag, ✅/⚠️, the corrected sentence in **bold**, romanization in grey for Cyrillic, and the user's input shown with ~~strikethrough~~ where it differs, then 1–3 bullet reasons.
2. **📊 Comparison table**, which scrolls horizontally.
3. **🇰🇷 Analogy** (native language).
4. **🧠 Fun fact**.
5. **📝 Will be added**: a checklist of new words, traps, grammar and etymology (all ticked by default).
6. Sticky buttons: **Save** · **Ask about this** (opens Ask with this result as context).

After saving, a toast shows: "📝 Notes updated: new verb *understand* · Progress 158 / 200 🎉".

## 4. 📚 Vocab
- Segmented control: Verbs · Adjectives · Nouns · Others
- Rows: `English key | count badge`, with the forms in all languages on a second line in small text
- Sorted by count (highest first). Search bar at the top.
- Filter chips: `0` · `1` · `2–9` · `10+`
- Tap a word → **Word detail**:
  - the forms in each language (editable)
  - the matching stems (advanced, collapsible)
  - every sentence that uses the word, with the match highlighted
  - related traps and etymology
  - "Practice this word" (AI suggests a sentence with it)

## 5. 💡 Practice next (from Home or Vocab)
- Grouped lists: Verbs / Adjectives / Nouns / Others, showing words used 0–1 times
- Button: **Suggest a sentence**, which shows an English sentence, the target words highlighted and 1–2 hints, with **Write it →**

## 6. 🧠 Review
- Shows the cards due today, then the session.
- Flashcard: front = English plus a target flag, back = the word plus romanization plus an example from your sentences.
- Buttons: Again · Hard · Good · Easy (SM-2)
- Quiz mode: 4 options, with the explanation shown after you answer.
- The session ends with "12 reviewed · 3 to repeat".

## 7. 📝 Notes
Tabs: **Sentences · Traps · Grammar · Etymology**
- Sentences: list cards (English plus 4 corrected versions), searchable
- Traps / Grammar / Etymology: Markdown rendered, newest first, searchable, editable, deletable
- Top-right menu: **Export Markdown** · **Export backup (JSON)**

## 8. 💬 Ask
- A chat UI. Each AI answer has an **"➕ Add to notes"** button.
- Tapping it lets the AI propose a destination (Trap / Grammar / Etymology) and the text, then you confirm.
- Context: optionally attach the last result or a word.

## 9. ⚙️ Settings
- Languages: list (drag to reorder), add/edit (code, name, flag, script, romanize)
- Native language for analogies; explanation language
- Goals: total words (200), uses per word (10)
- AI: proxy URL, access code, "Test connection"
- Data: Import legacy notes · Export · Backup / Restore · Reset

---

## Visual style
- Clean, light and dark modes, large tap targets (≥ 44 pt)
- Flags as emoji 🇹🇷 🇺🇿 🇰🇿 🇲🇳 (no image assets needed)
- Status colours: ✅ green, ⚠️ amber; count badges red / orange / yellow / green
- A Cyrillic-friendly font (the system font is fine), with romanization in a muted colour
