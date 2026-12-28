# Task: sample accuracy audit for ONE NCERT volume

Input: the volume name you are given (e.g. c08_ps_main). Its chapters are in data-src/q/<vol>/ch<NN>.json.
Its PDF is in data-src/volumes.json (field "pdf", relative to repo root C:/Users/prabh/Desktop/Soni_Quiz).

Sampling (do exactly this):
- For each chapter file, take questions at indices 0, step, 2*step ... where step = floor(N/8) (N = number of questions in that chapter, min step 1). That gives about 8 questions per chapter.

For EACH sampled question:
1. Find the book page (question field "page" = printed page number; PDF page = printed page + offset; find the offset from the chapter's first page). Read that PDF page with the Read tool (pages parameter). If the Read tool cannot render the PDF, render the page to PNG with pdftoppm into your own scratch subfolder and read the PNG. Do NOT use the garbled pdftotext text layer as evidence.
2. Check: (a) is the keyed option (options[correctIndex]) correct according to the book? (b) is the question stem supported by the book (not invented)? (c) is the explanation factually consistent with the book? (d) is there exactly one correct option among the 4 options?
3. Classify: OK, or one of: WRONG_KEY (book says a different option is right; give the right index), BAD_OPTIONS (two options both right / none right / garbled), NOT_IN_BOOK (fact not in this chapter), EXPLANATION_WRONG (explanation contradicts book).

Output: write data-src/audit/done/<vol>.json = {
  "vol": "<vol>",
  "checked": <number of sampled questions>,
  "issues": [ { "id": "...", "verdict": "WRONG_KEY|BAD_OPTIONS|NOT_IN_BOOK|EXPLANATION_WRONG", "book_page": <int>, "note": "short reason in English", "correctIndex": <int or null>, "fix": { "question": "...", "options": [4 strings], "correctIndex": <int>, "explanation": "..." } or null } ]
}
- Only include the sampled questions that have a problem in "issues". OK ones are not listed.
- For WRONG_KEY, set correctIndex to the right index, keep the options unchanged, and set fix = null unless the explanation text is also wrong.
- Keep all Hindi rules: Devanagari Hindi; technical terms/names in English as the book prints them; no Roman-script Hindi; no "option A/B" references; the correct option must not be the longest by character count.
- Write nothing else into the repo. Validate your JSON parses before finishing.
- Final reply: one line: "<vol>: checked N, issues M (WRONG_KEY a, BAD_OPTIONS b, NOT_IN_BOOK c, EXPLANATION_WRONG d)".
