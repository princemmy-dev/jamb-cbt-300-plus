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
      $("ranks").innerHTML=top.filter(r=>r.points>0).map((r,i)=>box('<b>'+(i+1)+'. '+esc(r.name)+(r.id===user.uid?" (you)":"")+'</b><span style="float:right">'+esc(r.points)+' pts</span>')).join("")||box("No rankings yet. Finish an exam to appear here.");
    }catch(e){$("ranks").innerHTML=box("Rankings are not available right now.")}
  }
  if($("live-alerts")){
    try{const list=(await rows(collection(db,"announcements"))).sort(newest);
      $("live-alerts").insertAdjacentHTML("beforeend",list.map(a=>box('<b>'+esc(a.title)+'</b><p>'+esc(a.body)+'</p>')).join("")||box("No announcements yet."));
    }catch(e){}
    $("loading")?.remove();
  }
  if($("live-library")){
    try{
      const [books,chapters,materials]=await Promise.all(["books","chapters","materials"].map(n=>rows(collection(db,n))));
      const read=(title,body)=>'<details style="margin-top:8px"><summary>'+esc(title)+'</summary><p style="white-space:pre-wrap;margin-top:6px">'+esc(body)+'</p></details>';
      const h=books.map(b=>box((String(b.cover).startsWith("data:image/jpeg;base64,")?'<img src="'+esc(b.cover)+'" alt="" style="width:90px;border-radius:8px;display:block">':'')+'<b>'+esc(b.title)+'</b>'+chapters.filter(c=>c.bookId===b.id).sort((x,y)=>newest(y,x)).map(c=>read(c.title,c.body)).join(""))).join("")
        +materials.filter(m=>m.type==="Syllabus"||m.type==="Lesson notes").sort(newest).map(m=>box('<small>'+esc(m.type)+' · '+esc(m.subject)+'</small>'+read(m.title,m.body))).join("");
      $("live-library").innerHTML='<h2>Library</h2><br>'+(h||box("Nothing has been added yet."));
    }catch(e){$("live-library").textContent="Could not load the library."}
  }
}
