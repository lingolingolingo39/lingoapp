# 📱 PolyGlot Steppe — App Development Docs

A phone app that turns the chat-based study method (see `study-method-instructions.md`) into a real app.
You write one sentence in several languages, the AI corrects and compares them, and the app keeps your notes, counts your vocabulary and drills it until every word is used 10×.

*(The name is a placeholder; change it to anything you like.)*

## Files in this folder
| File | What it's for | Read when |
|---|---|---|
| `README.md` | This overview | First |
| `CLAUDE.md` | Rules for an AI coding agent (Claude Code etc.) building the app | Put it in the repo root |
| `PRD.md` | Product requirements: who, what, features, MVP scope | Before building anything |
| `SCREENS.md` | Every screen, what's on it, and how the user moves between them | Building the UI |
| `DATA_MODEL.md` | Database tables, JSON shapes, and importing your existing notes | Building storage |
| `AI_PROMPTS.md` | The prompts and JSON output formats for the AI tutor | Building AI features |
| `TECH_SPEC.md` | Stack, architecture, word-counting algorithm, backend proxy, security | Setting up the project |
| `ROADMAP.md` | Step-by-step build plan in small milestones, with prompts you can paste | During the build |

## Key decisions (change them if you like)
- **One codebase for iPhone and Android**: React Native + Expo (TypeScript)
- **Offline-first**: all your data lives on the phone (SQLite). It works without internet except for AI calls.
- **AI**: the Claude API, called through a tiny backend proxy so the API key is **never** inside the app
- **Your data carries over**: an importer reads `turkic-mongolian-notes.md` + `vocab_counter.py`, so you start at 157 / 200, not 0
- **Export**: the app can always write the same `notes.md` format back out, so nothing is locked in

## How to use these docs
1. Create an empty repo and copy all these `.md` files into a `docs/` folder. Put `CLAUDE.md` in the repo root.
2. Also copy `turkic-mongolian-notes.md` and `vocab_counter.py` into `docs/legacy/`.
3. Open the repo with your coding agent and say: *"Read CLAUDE.md and docs/ROADMAP.md, then do Milestone 1."*
4. Go one milestone at a time. Test each one on your phone (Expo Go) before moving on.
