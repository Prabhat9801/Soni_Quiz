# Task: exhaustive quiz questions for ONE chapter of an NCERT volume (Hindi)

Inputs
- Volume entry: data-src/volumes.json (vol, pdf). Chapter entry: data-src/toc/<vol>.json → chapters[] (no, title_hi, pdf_start, pdf_end). Your chapter is given in your prompt.
- Read the book pages with the Read tool: `pages` parameter, max 10 pages per call, pages pdf_start..pdf_end of the volume's pdf. The page images are clear; read them directly (the text layer is garbled, do not use pdftotext).

Goal
A learner who answers all questions from this chapter must not need to re-read the chapter. Cover EVERY fact in the chapter: names, places, dates/years, numbers, causes, effects, definitions, terms, lists, sequences, differences, reasons, "kaun/kab/kahan/kyon" facts, map/picture captions that carry facts, and the chapter's exercise/boxed facts. Do not invent facts that are not in the book.

Structure
- First read through the chapter and identify its topics: the sub-headings (उप-शीर्षक) inside the chapter. Number them t01, t02, ... in order. A topic must be a real heading from the book.
- Then write questions topic by topic. Size follows content: a dense topic may need 40–60 questions, a thin one 8–12. Do not cap at a fixed number, but do not pad with near-duplicates.
- Mix types: "mcq" (default), "chronology" (arrange events in order, put the correct order in the question and options as sequences), "match" (match two lists, options as pairs), "assertion" (A/R style, written as one statement with 4 options), "truefalse" (question asks which statement is correct/incorrect), "date" (year/period questions).

Question rules
1. Hindi (Devanagari) for question, options and explanation. Keep proper names, technical terms and years as they are printed in the book. No Roman-script Hindi (no "mein", "hai", "kya", "ka", "ke", "ki", "aur").
2. Exactly 4 options, all different, all plausible for the topic. Exactly one is correct.
3. The correct option must NOT be the longest option by character count (no bias). Make wrong options similarly detailed.
4. correctIndex (0–3) must be spread evenly across the chapter: aim for each index about 25%. Choose the position deliberately.
5. No two questions with the same stem. No question that gives away another question's answer.
6. The explanation (व्याख्या) must be self-sufficient: 2–4 sentences stating the correct fact as the book says it (include the year/name/term), and a brief reason why the main distractor is wrong. Never refer to options by letter or position ("विकल्प A", "Option B", "(a)"). A learner who got it wrong must be able to learn the fact from the explanation alone.
7. Record the book's printed page number in "page" if visible, else the PDF page number.

Output
Write ONE JSON file: path given in your prompt (create folders). Shape:
{
  "vol": "<vol>",
  "chapter_no": <int>,
  "chapter_title_hi": "...",
  "topics": [{"id": "t01", "title_hi": "..."}],
  "questions": [
    {"id": "<vol>_ch<NN>_t01_q01", "topic": "t01", "type": "mcq",
     "question": "...", "options": ["...","...","...","..."], "correctIndex": 0,
     "explanation": "...", "page": 12}
  ]
}
- id format: <vol>_ch<NN>_t<TT>_q<QQ>, unique in the file.
- Write the JSON with valid syntax (use node -e "JSON.parse(...)" to check) before finishing.
- Write only your output file. Touch no other repo file.
- Final reply: 2–3 lines: number of topics, number of questions, correctIndex counts. Keep it short.
