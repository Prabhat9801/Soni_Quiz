# Soni Quiz — Project History (decision log)

Kept current per CLAUDE.md. Newest entries at the bottom.

## 2026-12-24 — Project created
- Cloned the `quiz-ITI` (Kundan) app architecture (React 19 + Vite, sql.js history, jspdf, Render/Docker) for NCERT History and Political Science, Class 6–12, Hindi medium.
- Pallavi's `quiz_2` app (test-series, negative marking) was reviewed and NOT used as base: Soni's goal is topic-wise learning and "no need to re-read", which Kundan's app already fits.
- Git: repo `Prabhat9801/Soni_Quiz`, work on `feature/soni-quiz-v1`. Never merge to `main` without the user saying so.
- `Old_NCERT_Hindi_Books/` (19 volumes, ~486 MB) is kept locally and gitignored.

## Source selection
- Old pre-NEP-2020 editions from the archive.org mirror of ncert.nic.in (items `ncert-<code>`, June 2021), plus Wayback/current NCERT site for Class 11 PS Part 2 chapters 7–10 and prelims. Details in `Old_NCERT_Hindi_Books/README.md`.
- Class 8 History Part 1 and Part 2 are the same book (91.6% text match). Questions are generated from Part 1 only; Part 2 TOC is kept in `data-src/toc/` but skipped for questions.
- Edition stamps: 18/19 volumes say 2020-21 (one session after the user's 2019–20 cut-off). Reported to the user; not changed.

## Structure
- Class → Subject → Part → Chapter → Topic. Parts are never merged in the UI.
- TOC per volume: `data-src/toc/<vol>.json`. Volume list: `data-src/volumes.json`.

## Question generation
- Method: each chapter read from page images (text layer is Kruti Dev–garbled), questions written per chapter by agents following `data-src/Q_TASK.md`, output `data-src/q/<vol>/ch<NN>.json`.
- Chapter 0 = prelims/preamble only where it has teaching content.
- Every question has `page` (printed page where possible, else PDF page).
- Known printed misprints (not asked): Watt patent year 1871 (1781?), Persian newspapers 1882 (1822?), Hindu literacy 63, Sarkaria 1998, Civics ₹300/₹600 vs ₹400/₹900 margin figures, Timur's death year (1404 vs 1405 — book's figure used).

## Totals (2026-12-24)
- 153 chapter files, 28,556 questions. Validator: `node data-src/validate.mjs` → 0 issues.
- Fix pass: 908 "correct option is longest" fixes, applied from `data-src/fix/done/`, script `data-src/fix/apply.mjs`.

## Still TODO (not done)
1. `scripts/build-questions.mjs`: merge `data-src/q` into `public/questions/` (per-topic files + manifest + all-questions), with the same validation.
2. Accuracy audit of each chapter against the page images (quiz-ITI did this with 32 agents; not yet done here).
3. App UI: 4-level picker (Class → Subject → Part → Chapter → Topic), progress/“Ab padhne ki zarurat nahi” logic, Galat Notebook. Home/Setup still show Kundan/ITI content.
4. Human spot-check of numeric questions and of the flagged printed-misprint items.

## Build + sample audit (2026-12-28)
- `scripts/build-questions.mjs` builds `public/questions/` (manifest tree Class → Subject → Part → Chapter → Topic, and one JSON per chapter). No all-questions.json (28 MB is too big to load; the app loads per chapter).
- Sample accuracy audit: 8 evenly spaced questions per chapter checked against page images by 18 agents (one per volume). Results in `data-src/audit/done/`; fixes applied via `data-src/audit/apply_audit.mjs`. Full 28,556-question audit NOT done.
- Final validator: 0 issues, build passes.
