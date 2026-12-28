import fs from 'fs';
import path from 'path';
const root='data-src/q';const issues=[];let files=0,total=0;const ids=new Set();
for(const vol of fs.readdirSync(root)){
  for(const f of fs.readdirSync(path.join(root,vol))){
    const p=path.join(root,vol,f); files++;
    let d; try{d=JSON.parse(fs.readFileSync(p,'utf8'));}catch(e){issues.push(p+': bad json');continue;}
    const qs=d.questions||[]; total+=qs.length;
    const stems=new Set();
    for(const q of qs){
      if(ids.has(q.id)) issues.push(p+': dup id '+q.id); ids.add(q.id);
      if(!Array.isArray(q.options)||q.options.length!==4||new Set(q.options).size!==4) issues.push(p+': bad options '+q.id);
      if(!(q.correctIndex>=0&&q.correctIndex<=3)) issues.push(p+': bad idx '+q.id);
      if(!q.explanation||!q.question) issues.push(p+': empty '+q.id);
      if(stems.has(q.question)) issues.push(p+': dup stem '+q.id); stems.add(q.question);
      if(q.type!=='assertion'&&q.type!=='chronology'&&q.type!=='match'&&Array.isArray(q.options)){
        const l=q.options.map(o=>String(o).length); const m=Math.max(...l.filter((_,i)=>i!==q.correctIndex));
        if(l[q.correctIndex]>m) issues.push(p+': correct longest '+q.id);
      }
      if(/विकल्प\s*[A-D]|Option [A-D]/.test(q.explanation||'')) issues.push(p+': option ref '+q.id);
    }
  }
}
console.log({files,total,ids:ids.size,issues:issues.length});
console.log(issues.join('\n'));
