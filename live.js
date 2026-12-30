import {getDocsFromCache} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
// Fills the student pages with real data from the database
export default async function({db,fs,user}){
  const {collection,doc,getDoc,getDocs,setDoc,query,orderBy,limit}=fs;
  const $=i=>document.getElementById(i);
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const fast=async q=>{try{const c=await getDocsFromCache(q);if(!c.empty){getDocs(q).catch(()=>{});return c}}catch(e){}return getDocs(q)};
  const rows=async q=>(await fast(q)).docs.map(d=>({id:d.id,...d.data()})).filter(d=>!d.hidden);
  const newest=(a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0);
  const box=h=>'<div style="background:var(--card,#fff);border:1px solid var(--line,#e5e7eb);border-radius:14px;padding:14px;margin-bottom:10px;font-size:13px;overflow-wrap:anywhere">'+h+'</div>';

  // points: keep the higher of this phone and the database, so logout does not reset them
  let mine=+get("cbt_points")||0;
  try{
    const ref=doc(db,"ranks",user.uid),old=(await getDoc(ref)).data();
    mine=Math.max(mine,old?.points||0);set("cbt_points",mine);
    await setDoc(ref,{name:(user.displayName||"Student").slice(0,40),points:mine});
  }catch(e){}

  // today's questions and the day streak come from real exam results
  let results=[];try{results=JSON.parse(get("cbt_results")||"[]")}catch(e){}
  const days=new Set(results.map(r=>r.date));
  let streak=0;const d=new Date();if(!days.has(d.toLocaleDateString()))d.setDate(d.getDate()-1);
  while(days.has(d.toLocaleDateString())){streak++;d.setDate(d.getDate()-1)}
  const today=results.filter(r=>r.date===new Date().toLocaleDateString()).reduce((a,r)=>a+r.total,0);
  if($("streak"))$("streak").textContent=streak;
  if($("statPts"))$("statPts").textContent=mine;
  if($("goalBox")){const p=Math.min(100,Math.round(today/20*100));
    $("goalBox").innerHTML='<div style="flex:1"><h4>Daily Practice Goal</h4><p>'+today+' of 20 questions today</p><div class="bar"><div style="width:'+p+'%"></div></div></div><b>'+p+'%</b>'}

  if($("ranks")){
    try{
      const want=+$("ranks").dataset.top||50;
      const top=(await rows(query(collection(db,"ranks"),orderBy("points","desc"),limit(50)))).filter(r=>r.points>0);
      const colour=["#F5B700","#9CA3AF","#CD7F32"];
      const cup=i=>'<svg width="30" height="30" viewBox="0 0 24 24" fill="'+colour[i]+'"><path d="M7 3h10v2h4v2a5 5 0 0 1-4.5 5A5 5 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1A5 5 0 0 1 7.5 12 5 5 0 0 1 3 7V5h4zM5 7a3 3 0 0 0 2 2.8V7zm14 0h-2v2.8A3 3 0 0 0 19 7z"/></svg>';
      const face=r=>'<span style="display:inline-flex;width:42px;height:42px;border-radius:50%;background:#DCFCE7;color:#166534;align-items:center;justify-content:center;font-weight:800">'+esc(String(r.name||"?")[0].toUpperCase())+'</span>';
      const row=(r,i)=>'<div style="display:flex;align-items:center;gap:12px;background:var(--card,#fff);border:'+(r.id===user.uid?"2px solid #16A34A":"1px solid var(--line,#e5e7eb)")+';border-radius:14px;padding:10px 14px;margin-bottom:8px"><b style="width:26px">'+(i<3?cup(i):i+1)+'</b>'+face(r)+'<b style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(r.name)+'</b><b style="color:#15803D">'+esc(r.points)+'</b></div>';
      const full=want>=50,me=top.findIndex(r=>r.id===user.uid);
      let h="";
      if(full&&top.length){
        h='<div style="display:flex;align-items:flex-end;gap:8px;background:linear-gradient(160deg,#0B7A45,#022C22);border-radius:20px;padding:18px 10px 0;margin-bottom:14px;color:#fff;text-align:center">'
          +[1,0,2].filter(i=>top[i]).map(i=>'<div style="flex:1;min-width:0">'+face(top[i])+'<div style="font-weight:800;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(top[i].name)+'</div><small>'+esc(top[i].points)+' pts</small><div style="height:'+[96,72,56][i]+'px;margin-top:6px;border-radius:12px 12px 0 0;background:rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center">'+cup(i)+'</div></div>').join("")+'</div>';
      }
      h+=top.slice(full?3:0,want).map((r,i)=>row(r,i+(full?3:0))).join("")||(top.length?"":box("No rankings yet. Finish an exam to appear here."));
      $("ranks").innerHTML=h;
      if(full&&me>-1&&get("cbt_premium")==="1"){
        const b=document.createElement("button");b.textContent="Share my position (#"+(me+1)+")";b.style.cssText="width:100%;padding:14px;border:0;border-radius:12px;background:#15803D;color:#fff;font-weight:800;margin-top:6px";
        b.onclick=()=>import("./share.js").then(m=>m.shareCard("#"+(me+1),"My leaderboard position, "+top[me].points+" points","I am number "+(me+1)+" on the CBT 300+ leaderboard"));
        $("ranks").append(b);
      }
    }catch(e){$("ranks").innerHTML=box("Rankings are not available right now.")}
  }
  if($("live-alerts")){
    try{const list=(await rows(collection(db,"announcements"))).sort(newest);
      $("live-alerts").insertAdjacentHTML("beforeend",list.map(a=>box('<details><summary style="font-weight:700;font-size:14px;cursor:pointer">'+esc(a.title)+'</summary><p style="white-space:pre-wrap;margin-top:10px">'+esc(a.body)+'</p></details>')).join("")||box("No announcements yet."));
    }catch(e){}
    $("loading")?.remove();
  }
  if($("live-library")){
    const root=$("live-library"),view=new URLSearchParams(location.search).get("view")||"library";
    const title={library:"My Library",summary:"Novel Summaries"}[view]||view;
    const el=(tag,text,click)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(click){x.onclick=click;
      const back=/^‹/.test(text||""),step=/chapter( ›)?$/i.test(text||"")&&!back;
      x.style.cssText=back?"display:inline-block;padding:9px 16px;margin-bottom:14px;border:0;border-radius:99px;background:#DCFCE7;color:#166534;font:700 13px system-ui;cursor:pointer"
        :step?"display:block;width:100%;padding:14px;margin-bottom:10px;border:0;border-radius:14px;background:#15803D;color:#fff;font:700 14px system-ui;cursor:pointer"
        :"display:block;width:100%;text-align:left;padding:16px;margin-bottom:10px;border-radius:16px;border:1px solid var(--line,#e5e7eb);border-left:5px solid #16A34A;background:var(--card,#fff);color:inherit;font:600 14px/1.45 system-ui;box-shadow:0 3px 10px rgba(0,0,0,.05);cursor:pointer"}return x};
    const page=(heading,...items)=>{const body=el("div");body.style.paddingBottom="20px";const h=el("h2",heading);h.style.cssText="font-size:21px;line-height:1.3;margin-bottom:14px";body.append(h,...items);root.replaceChildren(body);scrollTo(0,0)};
    const text=t=>{const p=el("div",t);p.style.cssText="white-space:pre-wrap;font:16px/1.75 system-ui;background:var(--card,#fff);border:1px solid var(--line,#e5e7eb);border-radius:18px;padding:18px;margin-bottom:16px;overflow-wrap:anywhere";return p};
    try{
      if(view==="Syllabus"||view==="Lesson notes"){
        const list=(await rows(collection(db,"materials"))).filter(m=>m.type===view).sort(newest);
        const home=()=>page(title,...(list.length?list.map(m=>el("button",m.subject+": "+m.title,()=>page(m.title,el("button","‹ Back",home),text(m.body)))):[el("p","Nothing has been added yet.")]));
        home();
      }else{
        const [books,chapters]=await Promise.all(["books","chapters"].map(n=>rows(collection(db,n))));
        const list=books.filter(b=>(b.shelf||"library")===view);
        const home=()=>page(title,...(list.length?list.map(b=>{const x=el("button",null,()=>open(b));if(String(b.cover).startsWith("data:image/jpeg;base64,")){const i=el("img");i.src=b.cover;i.alt="";i.style.cssText="width:70px;border-radius:8px;margin-right:12px;vertical-align:middle";x.append(i)}x.append(b.title);return x}):[el("p","No books yet.")]));
        const open=b=>{const ch=chapters.filter(c=>c.bookId===b.id).sort((x,y)=>(x.n||0)-(y.n||0)||newest(y,x));
          const read=i=>page(ch[i].title,el("button","‹ Chapters",()=>open(b)),text(ch[i].body),...(i>0?[el("button","Previous chapter",()=>read(i-1))]:[]),...(i<ch.length-1?[el("button","Next chapter ›",()=>read(i+1))]:[]));
          page(b.title,el("button","‹ Books",home),...(ch.length?ch.map((c,i)=>el("button",(i+1)+". "+c.title,()=>read(i))):[el("p","No chapters yet.")]))};
        home();
      }
    }catch(e){root.textContent="Could not load. Connect to the internet once, then try again."}
  }
}
