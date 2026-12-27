// Splits pasted, Word or CSV text into separate questions
export function parseText(text){
  const list=[];let q=null,keyMode=false;
  const num=c=>c.toUpperCase().charCodeAt(0)-65;
  const flush=()=>{if(q&&q.extra.length){if(!q.o.length&&q.a>-1&&q.extra.length>=2)q.o=q.extra;else q.q+=" "+q.extra.join(" ");q.extra=[]}};
  const start=(t,n)=>{flush();q={q:t,o:[],a:-1,n,extra:[]};list.push(q)};
  const option=t=>{if(/\*\s*$/.test(t)){q.a=q.o.length;t=t.replace(/\s*\*\s*$/,"")}q.o.push(t)};
  const lines=[];
  for(const raw of text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)){
    // several options on one line: A. x  B. y  C. z
    if(/(^|\s)\(?A[.)]\s.*\s\(?B[.)]\s/i.test(raw))lines.push(...raw.split(/\s+(?=\(?[A-Ea-e][.)]\s)/));else lines.push(raw);
  }
  for(const line of lines){
    let m;
    if(/^(answers?|answer key|marking (scheme|guide))\s*:?$/i.test(line)){flush();keyMode=true;continue}
    if(keyMode){for(const k of line.matchAll(/(\d{1,3})\s*[.):\-]?\s*\(?([A-E])\b/gi)){const t=list.find(x=>x.n===+k[1])||list[+k[1]-1];if(t)t.a=num(k[2])}continue}
    if(m=line.match(/^(?:correct\s+)?(?:ans|answer)\s*[:.\-]\s*\(?([A-E])\b/i)){if(q){q.a=num(m[1]);flush()}}
    else if(q&&(m=line.match(/^\(?([A-Ea-e])[.)]\s*(.+)$/))){flush();option(m[2])}
    else if(m=line.match(/^(?:Q(?:uestion)?\s*)?(\d{1,3})\s*[.)]\s*(.+)$/i))start(m[2],+m[1]);
    else if(!q||q.o.length||q.a>-1)start(line);
    else q.extra.push(line);
  }
  flush();
  return list.map(({q,o,a})=>({q,o,a}));
}
// Columns: Question, A, B, C, D, Answer
export function parseCSV(text){
  const rows=[[""]];let quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i],r=rows[rows.length-1];
    if(c==='"'){if(quoted&&text[i+1]==='"'){r[r.length-1]+='"';i++}else quoted=!quoted}
    else if(c===","&&!quoted)r.push("");
    else if(c==="\n"&&!quoted)rows.push([""]);
    else if(c!=="\r")r[r.length-1]+=c;
  }
  return rows.filter(r=>r[0].trim()&&!/^\W*question/i.test(r[0])).map(r=>({q:r[0].trim(),o:r.slice(1,5).map(x=>x.trim()).filter(Boolean),a:"ABCD".indexOf((r[5]||"?").trim().toUpperCase()||"?")}));
}
export const problem=q=>q.o.length<2?"needs options":q.a<0||q.a>=q.o.length?"needs an answer":"";
