# 📘 Multi-Language Sentence Study Method — Instructions

A study method for learning **several related languages at once** with Claude as a tutor.
It was built for 🇹🇷 Turkish · 🇺🇿 Uzbek · 🇰🇿 Kazakh · 🇲🇳 Mongolian, with a Korean native speaker and English as the working language, but it works for any language set.

---

## 1. Idea in one paragraph
The learner writes **one sentence in every target language** (spelled however they can, Latin letters are fine). Claude corrects each version, explains the mistakes in short, compares the languages side by side, and adds an analogy from the learner's native language plus a fun etymology. Every exchange is logged in a **living notes file**, and a small **vocabulary counter** script tracks how many times each word has been used. The learner aims to use a set number of core words a set number of times each.

---

## 2. Setup (one time)
1. Create a Claude **Project** and add three files:
   - `notes.md` — the living notes (template in section 7)
   - `vocab_counter.py` — counts word use in the practice sentences (section 8)
   - this instructions file
2. Paste the **Project instructions** from section 9 into the project's custom instructions, and adapt the languages, native language and goals.
3. Pick your goal. The original was:
   - **200 core words** (verbs + adjectives + nouns), then add the next batch of languages
   - focus on **verbs and adjectives**
   - every word used **10×**

---

## 3. A study session
| Step | Learner | Claude |
|---|---|---|
| 1 | Sends a sentence in all languages (or one language plus "…") | Corrects each language and fills in any missing ones |
| 2 | Asks follow-up questions ("why -lik?", "is this causative?") | Answers in short Q&A form, without touching the notes unless the learner says yes |
| 3 | Types **low frequency** | Lists the words used 0–1 times and suggests a sentence that practises them |
| 4 | Writes the suggested sentence | Back to step 1 |
| 5 | Types **md** | Sends the current notes file |

Tips that worked well:
- **Word pairs** are quick wins: "to hit / to break and to protect", "busy and free", "wash something / wash yourself".
- **Real-life sentences** (complaints, plans, stories) bring in the grammar naturally.
- Ask **"why?"** whenever something looks odd. Those answers became the best grammar notes.
- Partial input is fine: one language and "…" for the others, and Claude supplies the rest.

---

## 4. Reply format (each correction)
1. One block per language:
   - ✅ correct / ⚠️ needs fixes
   - the **corrected sentence** in bold
   - 1–3 short bullet reasons
2. **Cyrillic plus romanization** for Cyrillic-script languages (Kazakh, Mongolian).
3. A **📊 comparison table** of the key pattern across all languages.
4. A **native-language analogy** (e.g. Korean 해 주다 ≈ -ib bermoq / -ып беру / -ж өгөх).
5. A **🧠 fun fact / etymology**: shared roots, loanwords, false friends.
6. A closing line: `📝 Notes updated: … · Progress: X / 200`

Style: English, mobile-friendly, short bullets, no long paragraphs, at most one or two screens.

---

## 5. Shortcuts
| Command | What Claude does |
|---|---|
| *(a sentence in N languages)* | Correct, compare, explain, update notes and counter, give progress |
| **low frequency** | List the words used 0 or 1 times, grouped **Verbs / Adjectives / Nouns / Others**, then suggest a sentence using several of them |
| **next** / **new** | Suggest a new practice sentence (aimed at low-frequency verbs and adjectives) |
| **md** | Send the notes file as an attachment |
| *(a question)* | Answer it, with no notes change, and offer "Add to notes?" |
| **yes** (after the offer) | Add that point to the right notes section |

---

## 6. Claude's update workflow (after every corrected sentence)
1. **Section 1:** add the corrected sentence row.
2. **Section 2:** add any new core word to the right table (Verbs / Adjectives / Nouns / Others) with count `0`.
3. **Traps:** add a bullet for each real mistake (false friend, wrong case, borrowed word from a sister language, spelling).
4. **Grammar / etymology:** add a line if something new came up.
5. **Counter:** add regex stems for new words to `vocab_counter.py`, then run
   `python3 vocab_counter.py notes.md`
   - This rewrites the `#` column, sorts tables by frequency, and regenerates the **🔻 Practice next** list.
   - Check for false matches. If a count looks too high, tighten the stem (e.g. use `\b` word boundaries, or a negative lookahead `(?! …)`).
6. **Progress:** update the header line `(progress: X / 200)`, the section 2 title, and the per-table counts. The counter does not do this.
7. **Save** both files back to the project.

Rules:
- The notes are the single source of truth. Keep the section order and never delete history.
- "Others" (pronouns, particles, adverbs, phrases) are tracked but **don't count** toward the goal.
- Only add things to the notes after a correction, or when the learner says yes.

---

## 7. Notes file template
```markdown
# 🇹🇷 🇺🇿 🇰🇿 🇲🇳 Language Notes
Turkish · Uzbek · Kazakh · Mongolian

🎯 **Goal: 200 words → then batch 2 of languages!** (progress: 0 / 200 — verbs + nouns + adjectives you've used; 0-use words wait in 🔻 Practice next)

💪 **Focus:** verbs + adjectives · **Target:** every one of the 200 words used **10×**

---

## 1. Corrected sentences

| English | 🇹🇷 Turkish | 🇺🇿 Uzbek | 🇰🇿 Kazakh | 🇲🇳 Mongolian |
|---|---|---|---|---|

---

## 2. Vocabulary (0 used + 0 others)
*# = number of practice sentences (section 1) that use the word*

### Verbs (0)
| | 🇹🇷 | 🇺🇿 | 🇰🇿 | 🇲🇳 | # |
| --- | --- | --- | --- | --- | --- |

### Adjectives (0)
| | 🇹🇷 | 🇺🇿 | 🇰🇿 | 🇲🇳 | # |
| --- | --- | --- | --- | --- | --- |

### Nouns (0)
| | 🇹🇷 | 🇺🇿 | 🇰🇿 | 🇲🇳 | # |
| --- | --- | --- | --- | --- | --- |

### Others (0) — adverbs, pronouns, particles, phrases *(not counted toward the goal)*
| | 🇹🇷 | 🇺🇿 | 🇰🇿 | 🇲🇳 | # |
| --- | --- | --- | --- | --- | --- |

### 🔻 Practice next
(auto-generated by vocab_counter.py)

### ⚠️ Traps
- (newest first)

---

## 3. Grammar patterns
### (pattern name)
| 🇹🇷 | 🇺🇿 | 🇰🇿 | 🇲🇳 |
|---|---|---|---|

---

## 4. Etymology connections
- (shared roots, loanwords, false friends)
```

To change the languages, replace the flags and column headers everywhere. The counter reads columns 2–5 of each sentence row, so for a different number of languages you also change `range(4)` and the slicing in the script.

---

## 8. vocab_counter.py — how it works
- `STEMS` maps each English vocabulary key to one list of **regex stems per language**:
  ```python
  "wash (sth)": ([r"yıka(?!n)"], [r"\byuv(?!in)"], [r"\bжу(у|ды|ып|амын)\b"], [r"\bугаа"]),
  ```
- A sentence counts once for a word if **any language column** matches **any** of its stems (matched in lowercase).
- The key must match the first cell of the vocab row exactly. Rows without a key show `?`.
- Tables are re-sorted by count, highest first.
- Words used 0 times are listed in a table under **🔻 Practice next**; words used once are listed inline.
- Lessons learned:
  - Use `\b` boundaries for short stems. `boʻsh` matched inside `oʻsha`, and `угаа` matched inside `асуугаарай`.
  - Use lookaheads to keep apart words that share a root: `değiş(?!tir)` = change (intransitive) vs `değiştir` = change something.
  - Add common inflected forms when a sentence isn't counted (e.g. `oʻqigan`, `боссың`).

---

## 9. Project instructions to paste (adapt as needed)
```
I'm a [Korean] speaker learning [Turkish, Uzbek, Kazakh, Mongolian].
I'll send sentences in all languages (Latin spelling is OK). For each one:
- Correct every language (✅/⚠️, corrected sentence, short reasons).
- Use Cyrillic + romanization for Kazakh and Mongolian.
- Add a comparison table, a [Korean] analogy and a fun fact / etymology.
- Reply in English, mobile-friendly, short.
- If I give only some languages (or "..."), fill in the rest yourself.
After each sentence, update notes.md (sentence row, vocab, traps, grammar, etymology),
add stems to vocab_counter.py, run it, update progress, and save both files to the project.
End with "📝 Notes updated: … · Progress: X / 200".
Shortcuts: "low frequency" = list 0–1-use words grouped Verbs/Adjectives/Nouns/Others + suggest a sentence;
"next"/"new" = suggest a sentence; "md" = send the notes file.
Questions: answer without changing the notes, then offer to add them.
Goal: 200 core words (verbs + adjectives + nouns), each used 10×; focus on verbs and adjectives.
Sort vocab tables by frequency; new words start at 0; section order Verbs → Adjectives → Nouns → Others.
```
