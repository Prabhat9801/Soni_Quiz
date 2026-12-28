// Builds the app's question bank from data-src/q/<vol>/chNN.json.
//
// Output:
//   public/questions/manifest.json          class -> subject -> part -> chapter -> topic tree (+ counts, file paths)
//   public/questions/<vol>/chNN.json        one file per chapter (questions with topic ids)
//
// Validates first and exits non-zero if anything is wrong, so a broken draft never ships.
// Run: node scripts/build-questions.mjs
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SRC = path.join(ROOT, 'data-src', 'q');
const TOC = path.join(ROOT, 'data-src', 'toc');
const VOLUMES = path.join(ROOT, 'data-src', 'volumes.json');
const OUT = path.join(ROOT, 'public', 'questions');

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const HI_ROMAN = /\b(mein|hai|hota|hoti|hote|kya|aur|ke|ki|ka|se|ko|hain|kaun|kitna|kaise|liye|hoga|par|yeh)\b/;
const OPT_REF = /विकल्प\s*[A-D]|Option [A-D]|\b[A-D]\)|\([a-d]\)/;

const issues = [];
const seenIds = new Set();
const volumes = readJson(VOLUMES);
const volMeta = new Map(volumes.map((v) => [v.vol, v]));

// Clean output dir (only our generated folders)
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const manifest = { classes: [], totals: { chapters: 0, topics: 0, questions: 0 }, built: new Date().toISOString() };
const classMap = new Map();

const vols = fs.readdirSync(SRC).sort();
for (const vol of vols) {
  const meta = volMeta.get(vol);
  if (!meta) { issues.push(`${vol}: not in volumes.json`); continue; }
  const tocPath = path.join(TOC, `${vol}.json`);
  const toc = fs.existsSync(tocPath) ? readJson(tocPath) : { chapters: [] };
  const tocTitle = new Map(toc.chapters.map((c) => [c.no, c.title_hi]));

  const files = fs.readdirSync(path.join(SRC, vol)).filter((f) => f.endsWith('.json')).sort();
  const chapters = [];
  for (const f of files) {
    const rel = path.join(vol, f);
    const d = readJson(path.join(SRC, vol, f));
    const qs = d.questions || [];
    const topicIds = new Set((d.topics || []).map((t) => t.id));
    const stems = new Set();
    for (const q of qs) {
      if (seenIds.has(q.id)) issues.push(`${rel}: duplicate id ${q.id}`);
      seenIds.add(q.id);
      if (!q.question || !q.explanation) issues.push(`${rel}: empty field ${q.id}`);
      if (!Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4 || q.options.some((o) => !String(o).trim()))
        issues.push(`${rel}: bad options ${q.id}`);
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) issues.push(`${rel}: bad correctIndex ${q.id}`);
      if (stems.has(q.question)) issues.push(`${rel}: duplicate stem ${q.id}`);
      stems.add(q.question);
      if (OPT_REF.test(q.explanation || '')) issues.push(`${rel}: option reference in explanation ${q.id}`);
      if (HI_ROMAN.test([q.question, ...(q.options || []), q.explanation || ''].join(' '))) issues.push(`${rel}: roman hindi ${q.id}`);
      if (q.topic && !topicIds.has(q.topic)) issues.push(`${rel}: unknown topic ${q.topic} in ${q.id}`);
      const strict = !['assertion', 'chronology', 'match'].includes(q.type);
      if (strict && Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.correctIndex)) {
        const l = q.options.map((o) => String(o).length);
        if (l[q.correctIndex] > Math.max(...l.filter((_, i) => i !== q.correctIndex))) issues.push(`${rel}: correct option is longest ${q.id}`);
      }
    }
    // topic counts
    const topics = (d.topics || []).map((t) => ({ id: t.id, title: t.title_hi, count: qs.filter((q) => q.topic === t.id).length }));
    const chapterNo = d.chapter_no;
    const outRel = path.join(vol, `ch${String(chapterNo).padStart(2, '0')}.json`);
    fs.mkdirSync(path.join(OUT, vol), { recursive: true });
    fs.writeFileSync(path.join(OUT, outRel), JSON.stringify({ vol, chapter_no: chapterNo, title: tocTitle.get(chapterNo) || d.chapter_title_hi, topics, questions: qs }));
    chapters.push({
      no: chapterNo,
      title: tocTitle.get(chapterNo) || d.chapter_title_hi,
      file: outRel.split(path.sep).join('/'),
      count: qs.length,
      topics,
    });
    manifest.totals.topics += topics.length;
    manifest.totals.questions += qs.length;
    manifest.totals.chapters += 1;
  }
  chapters.sort((a, b) => a.no - b.no);

  if (!classMap.has(meta.class)) { classMap.set(meta.class, { class: meta.class, subjects: [] }); }
  const cls = classMap.get(meta.class);
  let subj = cls.subjects.find((s) => s.subject === meta.subject);
  if (!subj) { subj = { subject: meta.subject, parts: [] }; cls.subjects.push(subj); }
  subj.parts.push({
    vol,
    part: meta.part,
    label: meta.part === 'Main' ? meta.subject : `${meta.subject} — ${meta.part.replace('Part', 'Part ')}`,
    chapters,
    count: chapters.reduce((n, c) => n + c.count, 0),
  });
}

manifest.classes = [...classMap.values()].sort((a, b) => a.class - b.class);
for (const c of manifest.classes) c.subjects.sort((a, b) => (a.subject < b.subject ? -1 : 1));
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));

// ---- Fixed Practice Sets: per CLASS, 100 questions each, mixing all subjects of that class.
// Chapters are never split (a chapter bigger than 100 becomes its own set). A set stores refs only.
const SET_SIZE = 100;
fs.mkdirSync(path.join(OUT, 'sets'), { recursive: true });
const setsIndex = [];
const chapterQuestions = new Map();
const questionsOf = (file) => {
  if (!chapterQuestions.has(file)) chapterQuestions.set(file, readJson(path.join(OUT, file)).questions);
  return chapterQuestions.get(file);
};
for (const cls of manifest.classes) {
  const chapters = cls.subjects.flatMap((s) =>
    s.parts.flatMap((p) => p.chapters.map((c) => ({ ...c, subject: s.subject, part: p.part })))
  );
  // Pack whole chapters into sets of <= SET_SIZE. Each set takes the biggest remaining chapter that
  // still fits, from ANY subject of this class, so sets mix subjects. A chapter bigger than SET_SIZE is its own set.
  const remaining = [...chapters].sort((a, b) => b.count - a.count);
  const groups = [];
  while (remaining.length) {
    const first = remaining.shift();
    const g = [first];
    let n = first.count;
    if (n < SET_SIZE) {
      let idx = remaining.findIndex((c) => n + c.count <= SET_SIZE);
      while (idx !== -1) {
        const c = remaining.splice(idx, 1)[0];
        g.push(c);
        n += c.count;
        idx = remaining.findIndex((x) => n + x.count <= SET_SIZE);
      }
    }
    groups.push(g);
  }
  groups.forEach((g) => g.sort((a, b) => (a.subject === b.subject ? (a.part === b.part ? a.no - b.no : a.part < b.part ? -1 : 1) : a.subject < b.subject ? -1 : 1)));
  groups.forEach((g, i) => {
    const number = i + 1;
    const slug = `class${cls.class}-set-${String(number).padStart(2, '0')}`;
    const refs = g.map((ch) => ({
      file: ch.file,
      chapter: ch.title,
      subject: ch.subject,
      ids: questionsOf(ch.file).map((q) => q.id),
    }));
    const count = refs.reduce((n, r) => n + r.ids.length, 0);
    const subjects = [...new Set(g.map((c) => c.subject))];
    const label = `Class ${cls.class} · Set ${number}`;
    fs.writeFileSync(path.join(OUT, 'sets', `${slug}.json`), JSON.stringify({ slug, label, count, subjects, refs }));
    setsIndex.push({
      slug,
      class: cls.class,
      number,
      label,
      count,
      subjects,
      chapters: g.map((c) => c.title),
      file: `sets/${slug}.json`,
    });
  });
}
fs.writeFileSync(path.join(OUT, 'sets', 'index.json'), JSON.stringify(setsIndex));
manifest.totals.sets = setsIndex.length;
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));

console.log(`Built ${manifest.totals.questions} questions in ${manifest.totals.chapters} chapters, ${manifest.totals.topics} topics -> public/questions`);
if (issues.length) {
  console.error(`${issues.length} validation issues:`);
  console.error(issues.slice(0, 50).join('\n'));
  process.exit(1);
}
console.log('Validation: 0 issues');
