// Fills the student pages with real data from the database
export default async function({db,fs,user}){
  const {collection,doc,getDoc,getDocs,setDoc,query,orderBy,limit}=fs;
  const $=i=>document.getElementById(i);
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const rows=async q=>(await getDocs(q)).docs.map(d=>({id:d.id,...d.data()})).filter(d=>!d.hidden);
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
      const top=await rows(query(collection(db,"ranks"),orderBy("points","desc"),limit(+$("ranks").dataset.top||50)));
      $("ranks").innerHTML=top.filter(r=>r.points>0).map((r,i)=>box((i<3?'<svg width="22" height="22" viewBox="0 0 24 24" style="vertical-align:middle;margin-right:8px" fill="'+['#F5B700','#9CA3AF','#CD7F32'][i]+'"><path d="M7 3h10v2h4v2a5 5 0 0 1-4.5 5A5 5 0 0 1 13 15.9V18h3v3H8v-3h3v-2.1A5 5 0 0 1 7.5 12 5 5 0 0 1 3 7V5h4zM5 7a3 3 0 0 0 2 2.8V7zm14 0h-2v2.8A3 3 0 0 0 19 7z"/></svg>':'')+'<b>'+(i+1)+'. '+esc(r.name)+(r.id===user.uid?" (you)":"")+'</b><span style="float:right">'+esc(r.points)+' pts</span>')).join("")||box("No rankings yet. Finish an exam to appear here.");
    }catch(e){$("ranks").innerHTML=box("Rankings are not available right now.")}
  }
  if($("live-alerts")){
    try{const list=(await rows(collection(db,"announcements"))).sort(newest);
      $("live-alerts").insertAdjacentHTML("beforeend",list.map(a=>box('<b>'+esc(a.title)+'</b><p>'+esc(a.body)+'</p>')).join("")||box("No announcements yet."));
    }catch(e){}
    $("loading")?.remove();
  }
  if($("live-library")){
    const root=$("live-library"),view=new URLSearchParams(location.search).get("view")||"library";
    const title={library:"My Library",summary:"Novel Summaries"}[view]||view;
    const el=(tag,text,click)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(click){x.onclick=click;x.style.cssText="display:block;width:100%;text-align:left;padding:14px;margin-bottom:10px;border-radius:14px;border:1px solid var(--line,#e5e7eb);background:var(--card,#fff);color:inherit;font:600 14px system-ui;cursor:pointer"}return x};
    const page=(heading,...items)=>{const body=el("div");body.style.paddingBottom="20px";body.append(el("h2",heading),el("br"),...items);root.replaceChildren(body);scrollTo(0,0)};
    const text=t=>{const p=el("p",t);p.style.cssText="white-space:pre-wrap;line-height:1.7;margin-bottom:18px";return p};
    try{
      if(view==="Syllabus"||view==="Lesson notes"){
        const list=(await rows(collection(db,"materials"))).filter(m=>m.type===view).sort(newest);
        const home=()=>page(title,...(list.length?list.map(m=>el("button",m.subject+": "+m.title,()=>page(m.title,el("button","‹ Back",home),text(m.body)))):[el("p","Nothing has been added yet.")]));
        home();
      }else{
        const [books,chapters]=await Promise.all(["books","chapters"].map(n=>rows(collection(db,n))));
        const list=books.filter(b=>(b.shelf||"library")===view);
        const home=()=>page(title,...(list.length?list.map(b=>{const x=el("button",null,()=>open(b));if(String(b.cover).startsWith("data:image/jpeg;base64,")){const i=el("img");i.src=b.cover;i.alt="";i.style.cssText="width:70px;border-radius:8px;margin-right:12px;vertical-align:middle";x.append(i)}x.append(b.title);return x}):[el("p","No books yet.")]));
        const open=b=>{const ch=chapters.filter(c=>c.bookId===b.id).sort((x,y)=>newest(y,x));
          const read=i=>page(ch[i].title,el("button","‹ Chapters",()=>open(b)),text(ch[i].body),...(i>0?[el("button","Previous chapter",()=>read(i-1))]:[]),...(i<ch.length-1?[el("button","Next chapter ›",()=>read(i+1))]:[]));
          page(b.title,el("button","‹ Books",home),...(ch.length?ch.map((c,i)=>el("button",(i+1)+". "+c.title,()=>read(i))):[el("p","No chapters yet.")]))};
        home();
      }
    }catch(e){root.textContent="Could not load. Connect to the internet once, then try again."}
  }
}
