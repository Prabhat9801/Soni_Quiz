# Task: chapter table of contents for ONE NCERT volume

Volume info: data-src/volumes.json (find your entry by "vol").
PDF path = your entry's "pdf" (relative to repo root C:/Users/prabh/Desktop/Soni_Quiz).

Steps
1. Read the PDF with the Read tool, using the `pages` parameter (max 20 pages per call). Read the first ~12 pages to find the table of contents ("विषय सूची"/"अनुक्रम"). Read the TOC pages carefully. The Hindi text is clear in the page images.
2. Record every chapter: chapter number, Hindi title exactly as printed, and the PDF page range of the chapter body (the PDF page number, not the printed book page). Find the PDF page of each chapter start by reading the pages around the printed book page (printed page numbers are offset from PDF pages, usually by 6–20 because of prelims). Verify by reading the first page of each chapter and checking its heading. Use the last chapter's end = the page before the appendix/index/"references" section, or the last page of the PDF.
3. Include the prelims (आमुख/भूमिका/प्रस्तावना, the Constitution preamble page if present) as chapter 0 with its page range, ONLY if it is teaching content. Skip the publisher/credits pages.
4. Write the file data-src/toc/<vol>.json with exactly this shape:
{
  "vol": "<vol>",
  "pdf": "<pdf path>",
  "pdf_pages": <int, from pdfinfo or your reading>,
  "chapters": [
    {"no": 1, "title_hi": "...", "pdf_start": 10, "pdf_end": 25}
  ],
  "notes": "anything unclear, e.g. missing chapter or page ambiguity"
}
Rules
- Chapter ranges must not overlap; they must be in increasing order; they must cover all teaching chapters.
- Do not invent chapters. If a chapter is not in the book, do not add it.
- Write only the JSON file. Do not touch any other file in the repo. Validate the JSON parses (e.g., with node -e) before finishing.
- Final reply: one line per volume: number of chapters, and any notes. Keep the reply short.
