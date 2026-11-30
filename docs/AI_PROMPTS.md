# AI_PROMPTS — The AI Tutor

All AI calls go **through the backend proxy** (see TECH_SPEC). The app sends `{ task, payload }`, and the proxy adds the system prompt and calls the Claude API.
Every task returns **JSON only**, validated with a Zod schema in the app. On a validation error, retry once and then show a friendly error.

Variables in `{{…}}` come from Settings or the database.

---

## Shared system prompt (all tasks)
```
You are a warm, precise language tutor for a learner whose native language is {{native_lang}}.
Explanations are in {{explain_lang}}: short, mobile-friendly, bullet-style.
Target languages (in order): {{languages: code, name, script}}.
For Cyrillic-script languages, always give a Latin romanization.
Be accurate. If you are not sure about an etymology, say it is unconfirmed rather than inventing one.
Typical learner mistakes to watch for: words borrowed from a sister language (e.g. Turkish words in Uzbek/Kazakh),
wrong case (dative vs accusative), vowel harmony, missing special letters (ş ı ğ ç ö ü / ʻ / қ ғ ң ұ ү ө і ә / ө ү),
and wrong person endings. Return ONLY valid JSON matching the requested schema.
```

---

## Task 1: `correct` (Write & Correct)
**Input payload**
```json
{
  "english": "optional",
  "inputs": { "tr": "Elini yikayip gel", "uz": "elini yuviv kel", "kz": "yeldy juuyp kel", "mn": "" },
  "existing_words": [{ "key": "wash (sth)", "category": "verb", "forms": { "tr": "yıkamak" } }],
  "recent_traps": ["…last 30 trap texts, to avoid repeats…"]
}
```
**Instructions added to the user message**
```
Correct each language. Empty or "…" inputs: write the sentence yourself (status "filled").
Prefer the most natural everyday wording; mention a more formal alternative only if useful.
Pick ONE key pattern from this sentence for the comparison table.
Give a {{native_lang}} analogy and one fun fact / etymology.
Propose notes updates:
- new_words: only core words NOT in existing_words (match on meaning, reuse existing keys).
  Include regex stems per language that match the forms used in THIS sentence and common inflections.
  Stems are matched case-insensitively against lowercase text, Unicode-aware; use (?<!\p{L}) / (?!\p{L}) instead of \b.
- traps: one bullet per real mistake the learner made (skip if none). Do not repeat recent_traps.
- grammar / etymology: only if something genuinely new came up.
```
**Output schema**
```json
{
  "english": "Wash your hands and come",
  "languages": [
    {
      "code": "uz",
      "input": "elini yuviv kel",
      "corrected": "Qoʻlingni yuvib kel.",
      "romanization": null,
      "status": "fix",
      "reasons": ["hand = **qoʻl** (*el* is Turkish)", "converb **-ib**: yuv**ib**"]
    }
  ],
  "comparison": {
    "title": "\"Do X and come\"",
    "headers": ["", "wash and", "come"],
    "rows": [["🇹🇷", "yıka**yıp**", "gel"], ["🇺🇿", "yuv**ib**", "kel"]]
  },
  "analogy": "Turkic -(y)ıp / -ib / -ып ≈ Korean **-고** (손 씻고 와)",
  "fun_fact": "🇺🇿 qoʻl = 🇰🇿 қол = 🇹🇷 kol, but in Turkish it means **arm** 💪",
  "updates": {
    "new_words": [
      {
        "key": "hand", "category": "noun",
        "forms": { "tr": "el", "uz": "qoʻl", "kz": "қол", "mn": "гар" },
        "stems": { "tr": ["(?<!\\p{L})el(ler)?(in|im|i)(?!\\p{L})"], "uz": ["qoʻl"], "kz": ["(?<!\\p{L})қол(ың|ым|ды)(?!\\p{L})"], "mn": ["(?<!\\p{L})гар(аа|ын|ыг)(?!\\p{L})"] }
      }
    ],
    "traps": ["**hand**: 🇹🇷 **el** is Turkish only → 🇺🇿 **qoʻl** · 🇰🇿 **қол** · 🇲🇳 **гар**"],
    "grammar": [],
    "etymology": ["🇲🇳 **гарын үсэг** = 'hand letter' = signature ✍️"]
  }
}
```
**App-side checks after this call**
- Every new-word stem must compile (`new RegExp(s, 'iu')`).
- Each new word must match the new sentence in at least one language. If not, show "stem didn't match" and let the user edit it.
- Warn if a stem matches more than 40% of all sentences (it's probably too broad).

---

## Task 2: `suggest` (Low frequency / Next)
**Payload:** `{ "low_words": [{ "key": "try", "category": "verb", "use_count": 1 }], "recent_sentences": ["…last 10 English…"] }`
**Instructions:** write ONE natural, everyday English sentence (≤ 25 words) using 4–6 low words, preferring verbs and adjectives. Avoid repeating recent sentences. Give 1–2 short hints in target languages.
**Output**
```json
{
  "english": "I tried to understand this book, but I couldn't. Can you help me?",
  "target_words": ["try", "understand", "book", "help"],
  "hints": ["🇺🇿 *tushunishga harakat qildim*", "🇲🇳 *ойлгох гэж оролдсон*"]
}
```

---

## Task 3: `ask` (Q&A chat)
**Payload:** `{ "messages": [{ "role": "user", "content": "Why is it ekani and not egan?" }], "context": { "last_result": {} } }`
**Instructions:** answer briefly (≤ 1 phone screen), with tables when comparing languages and the native-language analogy when useful. Do NOT propose note updates here.
**Output:** `{ "answer_md": "…" }`

## Task 4: `file_note` ("Add to notes" from Ask)
**Payload:** `{ "question": "…", "answer_md": "…" }`
**Output**
```json
{ "kind": "grammar", "title": "\"That it is …\" with non-verbs", "body_md": "…condensed version, bullets/table…" }
```
`kind` ∈ `trap | grammar | etymology`. Keep it condensed, in the same style as the existing notes.

## Task 5: `quiz` (Review, optional AI variety)
**Payload:** `{ "words": [{ "key": "limit", "forms": {} }], "sentences": ["…sentences containing them…"] }`
**Output:** a list of `{ prompt, options[4], correct_index, explanation }`. A local, non-AI quiz generator is the default; this task is only for "smart" quizzes.

---

## Model & settings
- Model: the current **Claude Sonnet** model (check the latest model id in the Anthropic docs) for `correct` / `ask` / `file_note`. A smaller, faster model (Haiku) is fine for `suggest` and `quiz`.
- `max_tokens`: correct 2000 · ask 1200 · others 600. Temperature: the default.
- Use the API's structured-output / tool-use feature, if available, to force the JSON schema. Otherwise ask for JSON and validate it.
