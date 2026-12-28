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

## Data pipeline (status: drafts done, build done, picker UI done)
1. TOC done: `data-src/toc/<vol>.json` for all 19 volumes (chapter list, PDF page ranges). Volume list: `data-src/volumes.json`. `c08_hist_part2` is a duplicate of `c08_hist_part1` (91.6% same text) and is skipped for questions.
2. Question drafts: `data-src/q/<vol>/ch<NN>.json` (ch00 = prelims/preamble, only where teaching content). Written by agents from page images per `data-src/Q_TASK.md`; never written into `public/`.
   - Status (last update): ALL 153 chapters generated (`data-src/jobs.json` lists them; all `out` paths exist). Total 28,556 questions across 18 volumes.
   - Validator: `node data-src/validate.mjs` (JSON, dup ids, dup stems, bad options, option references in explanations, correct-option-longest, bad correctIndex). Last run: 28,556 questions, 0 dup ids, 0 dup stems, 0 bad option sets, 0 option-letter references. Fix pass done: all 908 "correct option is longest" flags and the 1 missing correctIndex (c09_ps_main ch00 q21) were fixed (data-src/fix/). Last run: 28,556 questions, 0 issues. Answer positions 25.2/25.1/25.0/24.8%.
3. DONE: `node scripts/build-questions.mjs` → `public/questions/manifest.json` (Class→Subject→Part→Chapter→Topic tree) + `public/questions/<vol>/chNN.json` (one file per chapter). Validates and exits non-zero on problems. No all-questions.json (28 MB; app loads per chapter).
4. Sample audit DONE: 8 questions per chapter (1,356 total) checked against page images; 43 fixes applied (`data-src/audit/done/`, applier `data-src/audit/apply_audit.mjs`). Full 28,556-question audit NOT done.
5. DONE: picker UI (`src/pages/Home.jsx`): tree with checkboxes at class/subject/part/chapter/topic; Learning or Exam mode; question count; timer; progress badges.
   - Progress (`src/lib/progress.js`): topic complete when ≥80% of its questions are answered correctly in the latest attempts; roll-up to chapter/part/subject/class.
   - Galat Notebook: wrong answers from history, quiz mode `galat`.
   - Data loader: `src/data/questionBank.js` (manifest + per-chapter fetch).

Known source issues (do not ask questions from these): printed misprints noted by agents — c11 History Watt patent year 1871 (1781?), Persian newspapers 1882 (1822?), c07 History Timur death year, c08 Civics Hindu literacy 63, c11 PS Part 2 Sarkaria 1998, c08 Civics ₹300/₹600 vs ₹400/₹900 margin figures.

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

## Practice Sets (done, class-wise)
- Built by `scripts/build-questions.mjs` into `public/questions/sets/` (index.json + one file per set; sets store question refs only).
- Total **151 sets**, per class: 6→21, 7→20, 8→20, 9→11, 10→14, 11→32, 12→33.
- Packing rule: a set = up to 100 questions, made of WHOLE chapters (a chapter is never split). A chapter bigger than 100 becomes its own set (so some sets are 100+). Sets may mix subjects of the same class only when chapters fit; currently only 2 sets mix subjects, because most chapters are 100+ questions. If mixing or exact 100 is wanted, the user must decide to split chapters.
- UI: `/practice-sets` (`src/pages/PracticeSets.jsx`), grouped by class. Worksheet PDF and Answer-key PDF per set (`src/pdf/practiceSetPdf.js`). Start = quiz mode `fixedset`, exam mode.
- Retry from History/Review reuses `setSlug` from the saved retry config; the Review label says "same questions, shuffled" for fixedset.

## Branches
- `feature/soni-quiz-v1` is the working branch (includes the class-wise sets, picker, progress, Galat, clear-selection button).
- `feature/soni-quiz-v2` was created from the same work and is kept as it is; do not change it unless the user asks.
- Never merge to `main` without the user asking.
