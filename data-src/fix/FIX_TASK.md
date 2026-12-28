# Task: fix "correct option is the longest" bias in ONE chapter file

Input: data-src/fix/work/<name>.json → { file, vol, chapter, items: [question, ...] }.
Each item has: id, question, options[4], correctIndex, explanation (and maybe type, page, topic).
In every item the correct option is strictly longer (in characters) than all three wrong options.

For EACH item:
- Keep correctIndex UNCHANGED and keep the same correct fact. Keep the stem unchanged unless it is wrong.
- Make the correct option NOT the longest: preferred = lengthen the wrong options with plausible, still-wrong detail (same style, same length or longer than the correct one). Or trim the correct option a little without losing accuracy (keep it a complete answer). Do not make options absurd.
- Wrong options must stay clearly wrong and plausible for the topic. The correct answer must stay the only correct one.
- 4 unique options, all non-empty.
- Keep Hindi (Devanagari). Technical terms, names, years, formulas may stay in English/digits as in the book. No Roman-script Hindi words (mein, hai, ka, ke, ki, aur, hota). No option letter/position references in explanation ("विकल्प", "Option A", "(a)").
- If the explanation quotes an option text you changed, update the explanation text minimally so it still matches. Otherwise leave explanation as is.
- Numeric answers: wrong options should use the same unit and similar precision; do not put the right value in a different format than the others.

Validate privately with a small node script (length check, uniqueness). Do NOT write into the repo except the output file.

Output: write data-src/fix/done/<name>.json = array of { id, options, explanation } for every item in input (even if unchanged). Final reply: one line with count.
