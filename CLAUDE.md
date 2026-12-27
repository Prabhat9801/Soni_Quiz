# Soni Quiz — Project Guide for Claude Code

Auto-loaded by Claude Code. Keep this file updated whenever a decision or structure changes (the user asked for this explicitly). Full decision log: `docs/PROJECT_HISTORY.md`.

## What this is
A fully client-side quiz/practice app for **NCERT History and Political Science (Civics), Classes 6–12, Hindi medium** — built so that a learner can cover the whole school syllabus through the quiz alone, without re-reading the book. Forked from the `quiz-ITI` (Kundan) app.

- No backend, no login. React 19 + Vite, react-router-dom, sql.js (history in IndexedDB via idb-keyval), Tailwind v4, jspdf.
- Deploys as a Docker/nginx static site (`Dockerfile`, `nginx.conf.template`), same as the other apps.

## Source books (local only — NOT in git)
`Old_NCERT_Hindi_Books/` (gitignored, ~486 MB). Pre-NEP-2020 NCERT editions, 19 volumes:
- Class_06 … Class_12, each with `History/` and `Political_Science/`.
- Class 8 History = 2 parts; Class 11 PS = 2 parts; Class 12 History = 3 parts; Class 12 PS = 2 parts.
- Book PDFs use legacy Kruti Dev–encoded Hindi: `pdftotext` output is garbled. **Read the PDF pages directly (page images) to generate questions**, do not rely on the raw text layer.
- `Old_NCERT_Hindi_Books/README.md` lists sources and caveats (Class 11 PS Part 2 chapter 10 and prelims partly unverified; 2020-21 reprint stamp on 18 of 19 volumes).

## Content rules (user's requirements)
- **Language:** Hindi (Devanagari), as in the books. Technical/proper terms, dates and formulas may stay as in the book. No Roman-script Hindi.
- **Exhaustive:** every fact, name, date/year, place, cause-effect, and chronology in a topic is covered. No fixed "15–20 per topic" cap — size follows the content.
- **Explanations matter:** every explanation must be self-sufficient, so a learner who got a question wrong can learn the fact from the explanation alone.
- **Question types:** MCQ with 4 options; for History also chronology/order, match-the-following, assertion–reason, true/false, and "kaun/kab/kahan" questions.
- **Quality rules (carried over from quiz-ITI):** exactly 4 unique options; correct answer must NOT be the longest option by default; answer positions balanced (~25% each); no duplicate stems; no "option A/B/C" references in explanations; correct key verified against the book page.

## Hierarchy (picker and data)
Class → Subject (History / Political Science) → Part (if the subject has parts) → Chapter → Topic (sub-heading of the chapter) → Questions.

Selection must show parts separately (e.g., "Class 12 History — Part 1 / Part 2 / Part 3"); parts are **never merged**.

Quiz scopes: single topic, chapter, part, subject, or class.

## Progress and "no need to re-read" logic
- A topic is **Complete** when every question in it has been attempted and ≥80% are correct in the latest attempt (threshold in `src/lib/progress.js`, once built).
- Chapter complete = all its topics complete; Part/Subject complete = all chapters complete; Class complete = all subjects complete.
- Each level shows a progress bar and a "✅ Ab padhne ki zarurat nahi" badge when complete.
- Galat Notebook: every wrong answer is kept; "sirf galat dobara" mode.

## Data pipeline (planned — update as built)
1. `data-src/manifest-plan.json` — class/subject/part/chapter/topic tree, built from each volume's table of contents (read from page images).
2. Per-chapter question drafts: `data-src/q/<class>/<subject>/<part>/<chapter>.json` (agents write these; never write into `public/`).
3. `node scripts/build-questions.mjs` — validates schema, counts, uniqueness, answer-position balance, longest-option bias, Roman-Hindi; writes `public/questions/` (per topic files) + `public/questions/manifest.json` + `all-questions.json`.
4. Accuracy audit: each chapter's questions re-checked against the book page images.

## Schema (per question)
```json
{ "id": "hist_c6_ch01_t01_q01", "question": "…", "options": ["…","…","…","…"],
  "correctIndex": 0, "explanation": "…", "type": "mcq|chronology|match|assertion|truefalse", "page": 12 }
```
`page` = book page number where the answer is found (verification aid).

## Commands
```
npm run dev      # local dev server
npm run build    # production build -> dist/
```

## Git / deploy rules
- Work on a feature branch; **never merge to `main`** and never push to `main` unless the user says so.
- Commit messages end with the Co-Authored-By line from the session instructions.
- Remote: `https://github.com/Prabhat9801/Soni_Quiz`.
