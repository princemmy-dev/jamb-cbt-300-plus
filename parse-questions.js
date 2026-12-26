// Splits pasted, Word or CSV text into separate questions
export function parseText(text){
  const list=[];let q=null;
  const start=t=>{q={q:t,o:[],a:-1};list.push(q)};
  for(const line of text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)){
    let m;
    if(m=line.match(/^(?:ans|answer)\s*[:.\-]\s*\(?([A-E])\b/i)){if(q)q.a=m[1].toUpperCase().charCodeAt(0)-65}
    else if(q&&(m=line.match(/^\(?([A-Ea-e])[.)]\s*(.+)$/))) q.o.push(m[2]);
    else if(m=line.match(/^(?:Q(?:uestion)?\s*)?\d{1,3}\s*[.)]\s*(.+)$/i)) start(m[1]);
    else if(!q||q.o.length||q.a>-1) start(line);
    else q.q+=" "+line;
  }
  return list;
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
