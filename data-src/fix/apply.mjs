import fs from 'fs';
import path from 'path';
const done='data-src/fix/done', work='data-src/fix/work';
let applied=0, skipped=[];
for (const f of fs.readdirSync(done)) {
  const items = JSON.parse(fs.readFileSync(path.join(done,f),'utf8'));
  const w = JSON.parse(fs.readFileSync(path.join(work,f),'utf8'));
  const file = w.file;
  const d = JSON.parse(fs.readFileSync(file,'utf8'));
  const byId = new Map(items.map(x=>[x.id,x]));
  for (const q of d.questions) {
    const x = byId.get(q.id); if (!x) continue;
    if (!Array.isArray(x.options) || x.options.length!==4 || new Set(x.options).size!==4 || x.options.some(o=>!o||!String(o).trim())) { skipped.push(f+': '+q.id); continue; }
    const ci = (x.correctIndex ?? q.correctIndex);
    q.options = x.options; q.correctIndex = ci; if (x.explanation) q.explanation = x.explanation; applied++;
  }
  fs.writeFileSync(file, JSON.stringify(d), 'utf8');
}
// manual: c09_ps_main ch00 q21 had no correctIndex; answer = index 0 (भारत के समस्त नागरिकों को)
const f9='data-src/q/c09_ps_main/ch00.json'; const d9=JSON.parse(fs.readFileSync(f9,'utf8'));
for (const q of d9.questions) if (q.id==='c09_ps_main_ch00_t01_q21' && q.correctIndex===undefined) q.correctIndex=0;
fs.writeFileSync(f9, JSON.stringify(d9), 'utf8');
console.log({applied, skipped});
