import fs from 'fs';
import path from 'path';
const dir='data-src/audit/done';
const manual=[];let applied=0,keyOnly=0,noop=0,notFound=[];
const q_index=new Map();
for (const v of fs.readdirSync('data-src/q')) for (const x of fs.readdirSync(path.join('data-src/q',v))) {
  const p=path.join('data-src/q',v,x); q_index.set(p, JSON.parse(fs.readFileSync(p,'utf8')));
}
const byId=new Map(); for (const [p,d] of q_index) for (const q of d.questions) byId.set(q.id,{p,q});
for (const f of fs.readdirSync(dir)) {
  const a=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  for (const it of a.issues||[]) {
    const hit=byId.get(it.id); if(!hit){notFound.push(it.id);continue;}
    const {q}=hit;
    if (it.fix && Array.isArray(it.fix.options) && it.fix.options.length===4 && new Set(it.fix.options).size===4 && Number.isInteger(it.fix.correctIndex)) {
      if (it.fix.question) q.question=it.fix.question;
      q.options=it.fix.options; q.correctIndex=it.fix.correctIndex;
      if (it.fix.explanation) q.explanation=it.fix.explanation;
      applied++;
    } else if (it.verdict==='WRONG_KEY' && Number.isInteger(it.correctIndex)) {
      q.correctIndex=it.correctIndex; keyOnly++;
    } else if (it.verdict==='EXPLANATION_WRONG' && it.fix && it.fix.explanation) {
      q.explanation=it.fix.explanation; applied++;
    } else { manual.push(`${f} ${it.id} ${it.verdict}: ${it.note||''}`); }
  }
}
for (const [p,d] of q_index) fs.writeFileSync(p, JSON.stringify(d),'utf8');
console.log({applied,keyOnly,manual:manual.length,notFound});
fs.writeFileSync('data-src/audit/manual.txt', manual.join('\n'));
