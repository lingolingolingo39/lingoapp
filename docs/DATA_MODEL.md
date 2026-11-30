# DATA_MODEL — Storage & Import

Local SQLite database (via `expo-sqlite` + Drizzle ORM). All ids are UUID strings, and all times are ISO strings.

## Tables

### `languages`
| column | type | example |
|---|---|---|
| code | text PK | `tr`, `uz`, `kz`, `mn` |
| name | text | Turkish |
| flag | text | 🇹🇷 |
| script | text | `latin` \| `cyrillic` |
| romanize | bool | true for kz, mn |
| sort_order | int | 0..n |
| active | bool | true |

### `sentences`
| column | type | notes |
|---|---|---|
| id | text PK | |
| english | text | "Wash your hands and come" |
| created_at | text | |
| source | text | `user` \| `suggested` |
| ai_payload | text (JSON) | full AI result, kept for re-display |

### `sentence_entries` (one per sentence per language)
| column | type | notes |
|---|---|---|
| sentence_id | text FK | |
| lang | text FK | |
| user_input | text | may be empty or "…" |
| corrected | text | used for counting |
| romanization | text | nullable |
| status | text | `ok` \| `fix` \| `filled` (AI-supplied) |
| reasons | text (JSON array) | |

### `words`
| column | type | notes |
|---|---|---|
| id | text PK | |
| key | text unique | English key, e.g. `wash (sth)` |
| category | text | `verb` \| `adjective` \| `noun` \| `other` |
| created_at | text | |
| use_count | int | **derived**, recomputed by the counter |

### `word_forms`
| column | type | notes |
|---|---|---|
| word_id | text FK | |
| lang | text FK | |
| display | text | `yıkamak` or `сақтау (keep) · қорғау (defend)` |
| stems | text (JSON array of regex strings) | e.g. `["yıka(?!n)"]` |

### `notes`
| column | type | notes |
|---|---|---|
| id | text PK | |
| kind | text | `trap` \| `grammar` \| `etymology` |
| title | text | grammar only (e.g. `"Want to"`) |
| body_md | text | Markdown |
| created_at | text | newest first in the UI |
| word_ids | text (JSON array) | optional links |

### `reviews` (spaced repetition)
| column | type | notes |
|---|---|---|
| word_id + lang | PK | |
| ease | real | starts at 2.5 |
| interval_days | int | |
| due_at | text | |
| reps | int | |
| lapses | int | |

### `settings` (single row, key → JSON)
`goal_words=200`, `target_uses=10`, `native_lang="Korean"`, `explain_lang="English"`, `proxy_url`, `access_code`

### `chat_messages` (Ask)
`id, role (user|assistant), content_md, created_at, context_json`

---

## Derived values
- **use_count(word)** = the number of sentences where **any** entry's `corrected` text (lowercased) matches **any** of the word's stems in that language. A sentence counts at most once per word.
- **progress** = count of words with `category ∈ {verb, adjective, noun}` and `use_count ≥ 1`.
- **low frequency** = words with `use_count ≤ 1`.
- **mastered** = words with `use_count ≥ target_uses`.

## Backup JSON shape
```json
{
  "version": 1,
  "exported_at": "2026-11-30T12:00:00Z",
  "settings": {},
  "languages": [],
  "sentences": [{ "id": "", "english": "", "created_at": "", "entries": [] }],
  "words": [{ "id": "", "key": "", "category": "verb", "forms": { "tr": { "display": "", "stems": [] } } }],
  "notes": [],
  "reviews": []
}
```

---

## Importing the existing notes (one time)
Source files: `docs/legacy/turkic-mongolian-notes.md` and `docs/legacy/vocab_counter.py`.

1. **Sentences**: in section `## 1. Corrected sentences`, every table row except the header and separator gives `| English | TR | UZ | KZ | MN |`. Store each one as a sentence with `corrected` filled, `user_input` empty and `status = ok`.
2. **Words**: under `## 2. Vocabulary`, the headings `### Verbs (…)`, `### Adjectives (…)`, `### Nouns (…)` and `### Others (…)` set the category. Each row gives `| key | tr | uz | kz | mn | # |`; ignore the `#` column, which is recomputed.
3. **Stems**: parse the `STEMS = { … }` dict in `vocab_counter.py`. Each entry is `"key": ([tr…], [uz…], [kz…], [mn…])`. Do it with a small Node/Python script at build time, not on the device, and output `seed.json`.
4. **Traps**: the bullets under `### ⚠️ Traps` become `kind = trap`, keeping their order (the top one is the newest).
5. **Grammar**: each `### title` block in `## 3. Grammar patterns` becomes `kind = grammar`, with the whole block as `body_md`.
6. **Etymology**: the bullets under `## 4. Etymology connections` become `kind = etymology`.
7. **Check**: after import, the app's counts must equal the `#` column in the legacy file, and progress must equal the number in the header line (157 at the time of writing). Write a test for this.

## Exporting Markdown
Rebuild exactly the legacy layout: header + progress line → section 1 table → section 2 tables (sorted by count) + 🔻 Practice next + ⚠️ Traps → section 3 → section 4. This keeps the export readable in chat and lets it be re-imported.
