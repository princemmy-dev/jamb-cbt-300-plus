// A comfortable reading view: headings, lists, text size, page colour and read aloud
export function reader(source){
  const get=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}};
  const set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const svg=d=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><path d="'+d+'"/></svg>';
  const SUN="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19";
  const PAPER="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7",MOON="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z";
  const PLAY=svg("M7 4l13 8-13 8z")+" Listen",STOP=svg("M6 6h12v12H6z")+" Stop";
  const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x};
  if(!document.getElementById("rdcss")){
    const css=el("style");css.id="rdcss";
    css.textContent=`.rd{--bg:#fff;--ink:#1F2937;--soft:#F0FDF4;--acc:#15803D;background:var(--bg);color:var(--ink);border-radius:20px;padding:14px 18px 24px;margin-bottom:16px;box-shadow:0 6px 24px rgba(0,0,0,.07);overflow-wrap:anywhere}
.rd[data-t=sepia]{--bg:#F8F0DC;--ink:#463526;--soft:#EFE3C6;--acc:#8A5A12}.rd[data-t=night]{--bg:#101826;--ink:#E5E7EB;--soft:#1D2A3D;--acc:#86EFAC}
.rd-bar{display:flex;gap:6px;flex-wrap:wrap;padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--soft)}
.rd-bar button{border:0;background:var(--soft);color:var(--ink);border-radius:10px;min-width:44px;padding:9px 10px;font:700 13px system-ui;cursor:pointer}
.rd-body{font-family:Georgia,'Times New Roman',serif;line-height:1.8}.rd-body p{margin:0 0 .9em}
.rd-body h3{font:800 .82em system-ui;letter-spacing:.06em;color:var(--acc);background:var(--soft);border-left:4px solid var(--acc);border-radius:8px;padding:10px 12px;margin:1.4em 0 .8em}
.rd-body ul{list-style:none;padding:0;margin:0 0 1em}.rd-body li{position:relative;padding:10px 12px 10px 30px;margin-bottom:8px;background:var(--soft);border-radius:12px;line-height:1.65}
.rd-body li:before{content:"";position:absolute;left:12px;top:1.2em;width:8px;height:8px;border-radius:50%;background:var(--acc)}.rd-time{font:600 12px system-ui;color:var(--acc);margin-bottom:10px}`;
    document.head.append(css);
  }
  const card=el("article","rd"),bar=el("div","rd-bar"),body=el("div","rd-body");
  let size=+get("cbt_rd_size",17);
  const apply=()=>{body.style.fontSize=size+"px";card.dataset.t=get("cbt_rd_theme","light")};
  const button=(label,name,fn)=>{const b=el("button");b.innerHTML=label;b.type="button";b.setAttribute("aria-label",name);b.onclick=fn;bar.append(b);return b};
  const resize=n=>{size=Math.min(26,Math.max(14,size+n));set("cbt_rd_size",size);apply()};
  button("A−","Smaller text",()=>resize(-1));button("A+","Bigger text",()=>resize(1));
  [[SUN,"light"],[PAPER,"sepia"],[MOON,"night"]].forEach(([icon,name])=>button(svg(icon),name+" page",()=>{set("cbt_rd_theme",name);apply()}));
  if(window.speechSynthesis){
    speechSynthesis.cancel();
    const listen=button(PLAY,"Read aloud",()=>{
      if(speechSynthesis.speaking){speechSynthesis.cancel();listen.innerHTML=PLAY;return}
      const parts=source.split(/\n+/).filter(p=>p.trim());listen.innerHTML=STOP;
      parts.forEach((p,i)=>{const u=new SpeechSynthesisUtterance(p);if(i===parts.length-1)u.onend=()=>listen.innerHTML=PLAY;speechSynthesis.speak(u)});
    });
    addEventListener("pagehide",()=>speechSynthesis.cancel());
  }
  // turn plain lines into headings, lists and paragraphs
  let list=null;
  for(const raw of source.split(/\r?\n/)){
    const line=raw.trim();if(!line){list=null;continue}
    const bullet=line.match(/^(?:[-•*]|\d{1,2}[.)])\s+(.*)$/);
    const heading=!bullet&&line.length<90&&(/^(chapter|part|unit)\s+\w+/i.test(line)||(/[A-Z]/.test(line)&&line===line.toUpperCase()));
    if(bullet){if(!list){list=el("ul");body.append(list)}list.append(el("li",null,bullet[1]));continue}
    list=null;
    if(heading){body.append(el("h3",null,line));continue}
    const p=el("p"),label=line.match(/^([A-Za-z][A-Za-z ]{1,24}:)\s+(.*)$/);
    if(label)p.append(el("b",null,label[1]+" "),label[2]);else p.textContent=line;
    body.append(p);
  }
  card.append(bar,el("div","rd-time",Math.max(1,Math.round(source.split(/\s+/).length/200))+" min read"),body);
  apply();return card;
}
