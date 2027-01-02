import {getDocsFromCache} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
// Sends visitors who are not signed in to the login page, and handles logout
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,doc,setDoc,getDoc,getDocs as serverDocs,collection,query,where,orderBy,limit,writeBatch,serverTimestamp,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const app=initializeApp({
  apiKey:"AIzaSyAQUGUvX55Dn4_jERqTTaKae74CuRkXgqY",
  authDomain:"cbt-300-plus.firebaseapp.com",
  projectId:"cbt-300-plus",
  appId:"1:749925363262:web:8d488cf23fb30a0146eb6f"
});
const auth=getAuth(app),db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});

const forget=keys=>{try{keys.forEach(k=>localStorage.removeItem(k))}catch(e){}};

onAuthStateChanged(auth,user=>{
  if(!user){
    forget(["cbt_logged_in","cbt_name"]);
    location.replace("./login.html");
    return;
  }
  try{
    localStorage.setItem("cbt_logged_in","1");
    localStorage.setItem("cbt_name",user.displayName||user.email.split("@")[0]);
    localStorage.setItem("cbt_email",user.email);
    premiumAndCodes(user);
    banners();
    examContent(user);
    videos();
    guide();
    theory(user);
    import("./live.js").then(m=>m.default({db,user,fs:{collection,doc,getDoc,getDocs,setDoc,query,orderBy,limit}})).catch(()=>{});
    helpDesk(user);
    // shows this student on the admin page
    if(!window.beat)window.beat=setInterval(()=>setDoc(doc(db,"users",user.uid),{lastSeen:serverTimestamp()},{merge:true}).catch(()=>{}),240000);
    setDoc(doc(db,"users",user.uid),{name:user.displayName||"",email:user.email,points:+localStorage.getItem("cbt_points")||0,questions:+localStorage.getItem("cbt_qdone")||0,lastSeen:serverTimestamp()},{merge:true}).catch(()=>{});
  }catch(e){}
});

// Replaces the old logout() on profile.html
window.logout=async()=>{
  try{await signOut(auth)}
  catch(e){alert("Could not log out. Check your internet and try again.");return}
  forget(["cbt_logged_in","cbt_name","cbt_points","cbt_qdone","cbt_results","cbt_avatar"]);
  location.replace("./login.html");
};

const say=m=>window.toast?window.toast(m):alert(m);
const setPremium=on=>{try{on?localStorage.setItem("cbt_premium","1"):localStorage.removeItem("cbt_premium")}catch(e){}};
// Premium comes from the database; codes arrive as personal notifications
async function premiumAndCodes(user){
  try{setPremium((await getDoc(doc(db,"premium",user.uid))).exists())}catch(e){}
  let mine=[];
  try{mine=(await getDocs(query(collection(db,"notifications"),where("to","==",user.uid)))).docs.map(d=>d.data())}catch(e){return}
  if(!mine.length)return;
  // no code card for Premium students, or once the code has been used
  try{
    if((await getDoc(doc(db,"premium",user.uid))).exists())return;
    const latest=mine.slice().sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0))[0];
    const saved=await getDoc(doc(db,"codes",latest.code));
    if(!saved.exists()||saved.data().usedBy)return;
  }catch(e){return}
  const code=mine.sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0))[0].code;
  const input=document.getElementById("codeInput");if(input)input.value=code;
  const wrap=document.querySelector(".wrap");
  if(wrap&&location.pathname.endsWith("announcements.html")){
    const card=document.createElement("a");card.href="./pay.html";
    card.style.cssText="display:block;background:#064E3B;color:#fff;border-radius:14px;padding:16px;margin-bottom:12px;text-decoration:none";
    card.textContent="Your Premium code: "+code+". Tap to activate.";wrap.prepend(card);
  }
}
window.checkMyCode=()=>{const i=document.getElementById("codeInput");say(i&&i.value?"Your code is filled in below":"No code yet. It will appear under your bell.")};
window.unlockPremium=async()=>{
  const code=document.getElementById("codeInput").value.trim().toUpperCase(),user=auth.currentUser;
  if(!code||!user)return say("Enter your code");
  try{
    const b=writeBatch(db);
    b.update(doc(db,"codes",code),{usedBy:user.uid,usedAt:serverTimestamp()});
    b.set(doc(db,"premium",user.uid),{code,at:serverTimestamp()});
    await b.commit();
    setPremium(true);say("Premium unlocked");setTimeout(()=>location.href="./home.html",1200);
  }catch(e){say("That code is not valid for this account, or was already used")}
};

// Banners published in Admin replace the built-in homepage slides
async function banners(){
  if(!window.showBanners)return;
  try{
    const live=async q=>(await getDocs(q)).docs.map(d=>d.data()).filter(d=>!d.hidden);
    const newest=(x,y)=>(y.at?.seconds||0)-(x.at?.seconds||0);
    let items=(await live(collection(db,"banners"))).filter(x=>x.image.startsWith("data:image/jpeg;base64,")).sort(newest).map(x=>({image:x.image,link:x.link}));
    const set=(await live(query(collection(db,"materials"),where("type","==","Banner settings")))).sort(newest)[0];
    if(set)items=items.slice(0,set.count);
    (await live(query(collection(db,"materials"),where("type","==","Event"))))
      .map(m=>({type:"event",title:m.title,color:m.color,image:m.image||"",end:new Date(m.date+"T"+(m.time||"00:00")).getTime()}))
      .filter(m=>m.end>Date.now()-864e5).sort((x,y)=>x.end-y.end).slice(0,3).forEach(m=>items.push(m));
    const text=JSON.stringify(items);
    if(text===localStorage.getItem("cbt_banners"))return;
    window.showBanners(items);
    localStorage.setItem("cbt_banners",text);
  }catch(e){}
}

// faster repeat visits
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});

// Profile photo: kept in the database so it survives reloads, logout and new devices
const isPhoto=p=>typeof p==="string"&&p.startsWith("data:image/jpeg;base64,");
const readPhoto=()=>{try{return localStorage.getItem("cbt_avatar")}catch(e){return null}};
function paintPhoto(p){
  if(!isPhoto(p))return;
  ["headerAvatar","bigAvatar","leadAvatar"].forEach(id=>{
    const el=document.getElementById(id);if(!el)return;
    const img=new Image();img.src=p;img.alt="You";img.style.cssText="width:100%;height:100%;object-fit:cover;border-radius:50%";
    if(id==="headerAvatar")el.style.cssText="position:static;width:100%;height:100%;background:none;border:0;padding:0";
    el.replaceChildren(img);
  });
}
paintPhoto(readPhoto());
onAuthStateChanged(auth,async user=>{
  if(!user)return;
  const ref=doc(db,"users",user.uid),save=p=>setDoc(ref,{photo:p},{merge:true}).catch(()=>{});
  document.getElementById("photoInput")?.addEventListener("change",()=>setTimeout(()=>{const p=readPhoto();if(isPhoto(p)){save(p);paintPhoto(p)}},1500));
  const remove=window.removePhoto;
  if(remove)window.removePhoto=()=>{remove();save("")};
  try{
    const cloud=(await getDoc(ref)).data()?.photo,local=readPhoto();
    if(isPhoto(cloud)){localStorage.setItem("cbt_avatar",cloud);paintPhoto(cloud)}
    else if(cloud===""){localStorage.removeItem("cbt_avatar")}
    else if(isPhoto(local))save(local);
  }catch(e){}
});

// Gives the exam page the uploaded questions and the newest settings for its exam
async function examContent(user){
  if(!window.startExam)return;
  try{
    const fast=async q=>{try{const c=await getDocsFromCache(q);if(!c.empty){getDocs(q).catch(()=>{});return c}}catch(e){}return getDocs(q)};
    const live=async q=>(await fast(q)).docs.map(d=>d.data()).filter(d=>!d.hidden);
    const sets=await live(collection(db,"questions"));
    const saved=(await live(query(collection(db,"materials"),where("type","==","Exam settings")))).sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0));
    const exam=new URLSearchParams(location.search).get("mode")==="WAEC"?"WAEC":"JAMB";
    let prem;try{prem=(await getDoc(doc(db,"premium",user.uid))).exists()}catch(e){}
    window.startExam(sets,saved.find(d=>d.exam===exam),prem);
  }catch(e){window.startExam()}
}

// Video lessons play inside the app
async function videos(){
  const box=document.getElementById("videos");if(!box)return;
  try{
    const list=(await getDocs(query(collection(db,"materials"),where("type","==","Videos")))).docs.map(d=>d.data()).filter(v=>!v.hidden).sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0));
    const cards=list.map(v=>{
      const id=(v.body.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/live\/|\/embed\/)([\w-]{11})/)||[])[1];if(!id)return null;
      const card=document.createElement("div"),frame=document.createElement("iframe"),title=document.createElement("b"),sub=document.createElement("small");
      card.className="video";frame.referrerPolicy="strict-origin-when-cross-origin";frame.src="https://www.youtube-nocookie.com/embed/"+id+"?playsinline=1&rel=0";
      frame.allow="encrypted-media; picture-in-picture; fullscreen";frame.allowFullscreen=true;frame.loading="lazy";frame.title=v.title;
      title.textContent=v.title;sub.textContent=v.subject;card.append(frame,title,sub);return card}).filter(Boolean);
    if(cards.length)box.replaceChildren(...cards);else box.textContent="No video lessons yet.";
  }catch(e){box.textContent="Could not load videos. Check your internet."}
}

// Help page: send a message to the admins and read their replies
async function helpDesk(user){
  const box=document.getElementById("tickets"),send=document.getElementById("helpSend");if(!box)return;
  const load=async()=>{
    try{
      const list=(await getDocs(query(collection(db,"tickets"),where("uid","==",user.uid)))).docs.map(d=>d.data()).sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0));
      box.replaceChildren(...list.map(t=>{const c=document.createElement("div"),m=document.createElement("b"),r=document.createElement("small");c.className="video";m.textContent=t.message;r.textContent=t.reply?"Admin: "+t.reply:"Waiting for a reply";c.append(m,r);return c}));
      if(!list.length)box.textContent="No messages yet.";
    }catch(e){box.textContent="Could not load your messages."}
  };
  send.onclick=async()=>{
    const input=document.getElementById("helpText"),message=input.value.trim();if(!message)return;
    send.disabled=true;
    try{await setDoc(doc(collection(db,"tickets")),{uid:user.uid,name:user.displayName||"",email:user.email,message,reply:"",at:serverTimestamp()});input.value="";await load()}
    catch(e){alert("Not sent. Check your internet and try again.")}
    send.disabled=false;
  };
  load();
}

// In-app pop-ups instead of the browser's "site says" boxes
function ask(message,choice=true){
  return new Promise(done=>{
    const wrap=document.createElement("div"),card=document.createElement("div"),text=document.createElement("p"),row=document.createElement("div");
    wrap.style.cssText="position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:24px";
    card.setAttribute("role","dialog");card.style.cssText="background:var(--card,#fff);color:var(--text,#111827);border-radius:18px;padding:22px;width:100%;max-width:340px;text-align:center;font:15px system-ui";
    text.textContent=message;text.style.margin="0 0 18px";
    const button=(label,value,main)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="padding:12px 20px;margin:0 4px;border-radius:10px;font:700 14px system-ui;cursor:pointer;border:1px solid "+(main?"#15803D":"#D1D5DB")+";background:"+(main?"#15803D":"transparent")+";color:"+(main?"#fff":"inherit");b.onclick=e=>{e.stopPropagation();wrap.remove();done(value)};row.append(b)};
    if(choice)button("Cancel",false);
    button("OK",true,true);
    card.append(text,row);wrap.append(card);document.body.append(wrap);
  });
}
window.ask=ask;
window.alert=message=>{ask(String(message),false)};

// WAEC theory and practical: write, reveal the model answer, score yourself
async function theory(user){
  const box=document.getElementById("theory");if(!box)return;
  try{
    let prem=false;try{prem=(await getDoc(doc(db,"premium",user.uid))).exists()}catch(e){}
    const get=async type=>(await getDocs(query(collection(db,"materials"),where("type","==",type)))).docs.map(d=>d.data()).filter(d=>!d.hidden);
    const sets=[...await get("Theory"),...await get("Practical")];
    if(!sets.length){box.textContent="No theory or practical questions yet.";return}
    const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x};
    const pick=el("select"),area=el("div");
    const names=[...new Set(sets.map(s=>s.type+": "+s.subject))];
    names.forEach(n=>pick.append(el("option",n)));
    const show=()=>{
      let items=sets.filter(s=>s.type+": "+s.subject===pick.value).flatMap(s=>s.items);
      const total=items.length;if(!prem)items=items.slice(0,10);
      area.replaceChildren(...items.map((q,i)=>{
        const card=el("div",null,"video"),write=el("textarea"),button=el("button","Show model answer","send"),answer=el("div");
        card.append(el("b",(i+1)+". "+q.q));
        if(q.image&&q.image.startsWith("data:image/jpeg;base64,")){const img=el("img");img.src=q.image;img.alt="Diagram";img.style.width="100%";card.append(img)}
        write.rows=5;write.placeholder="Write your answer";
        button.onclick=()=>{
          answer.replaceChildren(el("b","Model answer"),el("p",q.answer));
          if(q.marking)answer.append(el("b","Marking points"),el("p",q.marking),el("small","Tick each point in your answer to score yourself."));
          button.remove()};
        card.append(write,button,answer);return card}));
      if(total>items.length)area.append(el("p","Upgrade to Premium to see all "+total+" questions."));
    };
    pick.onchange=show;box.replaceChildren(pick,area);show();
  }catch(e){box.textContent="Could not load. Check your internet."}
}

// Header: same photo and initial on every page, and a bell dot only for unread items
const bell=document.querySelector("header .bell");
onAuthStateChanged(auth,async user=>{
  if(!user)return;
  const icon=document.querySelector("header .user"),name=user.displayName||user.email;
  const header=photo=>{
    if(!icon)return;
    const pic=document.createElement("span"),letter=document.createElement("span");
    letter.id="userInitial";letter.textContent=name[0].toUpperCase();
    pic.id="headerAvatar";pic.style.cssText="position:static;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:none;border:0;border-radius:50%;overflow:hidden";
    if(isPhoto(photo)){const img=new Image();img.src=photo;img.alt="You";img.style.cssText="width:100%;height:100%;object-fit:cover";pic.append(img)}
    else pic.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#166534" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/></svg>';
    icon.style.overflow="visible";icon.replaceChildren(pic,letter);
  };
  header(readPhoto());
  getDoc(doc(db,"users",user.uid)).then(d=>{const p=d.data()?.photo;if(isPhoto(p))header(p)}).catch(()=>{});

  const key="cbt_seen_"+user.uid,onAlerts=location.pathname.endsWith("announcements.html");
  const seen=()=>+localStorage.getItem(key)||0;
  let dot=bell&&(bell.querySelector("i")||bell.appendChild(document.createElement("i")));
  if(dot){bell.style.position="relative";dot.style.cssText="position:absolute;top:7px;right:8px;width:8px;height:8px;border-radius:50%;background:#22C55E;display:none"}
  const latest={};
  const update=()=>{
    const newest=Math.max(0,...Object.values(latest));
    if(onAlerts&&newest)localStorage.setItem(key,newest);
    if(dot)dot.style.display=newest>seen()?"block":"none";
  };
  const notify=async(title,body,id)=>{
    if(!("Notification" in window)||Notification.permission!=="granted")return;
    const reg=await navigator.serviceWorker?.ready;
    reg?.showNotification(title,{body,tag:id,icon:"./icon-192.png"});
  };
  const watch=(name,source,show)=>{
    let first=true;
    onSnapshot(source,snap=>{
      latest[name]=Math.max(0,...snap.docs.map(d=>d.data()).filter(d=>!d.hidden).map(d=>d.at?.seconds||0));
      snap.docChanges().forEach(c=>{const d=c.doc.data();
        // alert the phone for items that arrived since the last look
        if(c.type==="added"&&!d.hidden&&(d.at?.seconds||0)>seen()&&(!first||seen()))show(d,c.doc.id)});
      first=false;update();
    },()=>{});
  };
  watch("news",collection(db,"announcements"),(d,id)=>notify(d.title,d.body,id));
  watch("mine",query(collection(db,"notifications"),where("to","==",user.uid)),(d,id)=>notify("Your Premium code","Open CBT 300+ to activate it.",id));
});
// the phone asks for permission when the student taps the bell
bell?.addEventListener("click",()=>{if("Notification" in window&&Notification.permission==="default")Notification.requestPermission()});

// Save content on the phone while online so the app works offline later
onAuthStateChanged(auth,async user=>{
  if(!user)return;
  // an added subject shows only once it has questions
  if(window.addSubjects)Promise.all(["subjects","questions"].map(n=>getDocs(collection(db,n)).then(s=>s.docs.map(d=>d.data()).filter(d=>!d.hidden)))).then(([subjects,sets])=>window.addSubjects(subjects.map(s=>s.name).filter(n=>sets.some(q=>q.subject===n&&q.items?.length)))).catch(()=>{});
  if(!navigator.onLine||Date.now()-(+localStorage.getItem("cbt_saved")||0)<36e5)return;
  try{
    await Promise.all(["questions","materials","books","chapters","subjects","announcements","banners"].map(n=>getDocs(collection(db,n))));
    await getDoc(doc(db,"premium",user.uid));
    localStorage.setItem("cbt_saved",Date.now());
  }catch(e){}
});

// Subject combinations and institutions, as uploaded by admin
async function guide(){
  const box=document.getElementById("guide"),search=document.getElementById("gsearch");if(!box)return;
  const combo=new URLSearchParams(location.search).get("view")!=="school";
  document.getElementById("gtitle").textContent=combo?"Subject Combination":"Institution Choice";
  try{
    const items=(await getDocs(query(collection(db,"materials"),where("type","==",combo?"Combination":"Institution")))).docs.map(d=>d.data()).filter(d=>!d.hidden).flatMap(d=>d.items||[]).sort((a,b)=>a.course.localeCompare(b.course));
    const el=(tag,text)=>{const x=document.createElement(tag);x.textContent=text||"";return x};
    const fix=s=>/use of english|^english/i.test(s)?"English":/^math/i.test(s)?"Maths":s;
    const draw=()=>{
      const q=search.value.trim().toLowerCase();
      const list=items.filter(i=>(i.course+" "+(i.school||"")).toLowerCase().includes(q));
      box.replaceChildren(...list.map(i=>{
        const card=el("div");card.className="video";card.append(el("b",i.course));
        if(combo){
          const subs=i.subjects.map(fix),button=el("button","Practise these subjects");button.className="send";
          button.onclick=()=>location.href="./exam.html?mode=JAMB&subject="+encodeURIComponent(subs[0])+"&subjects="+encodeURIComponent(subs.join(","));
          card.append(el("p",i.subjects.join(", ")),button);
        }else card.append(el("p",i.school),el("p","Cut-off: "+i.cutoff),el("small",i.requirements));
        return card}));
      if(!list.length)box.textContent=items.length?"No match. Try another spelling.":"Nothing has been added yet.";
      else box.append(el("small","Confirm with the JAMB brochure and the school before you apply."));
    };
    search.oninput=draw;draw();
  }catch(e){box.textContent="Could not load. Check your internet."}
}

// saved content first, so pages do not wait for the network; it refreshes quietly
async function getDocs(q){
  try{const c=await getDocsFromCache(q);if(!c.empty){serverDocs(q).catch(()=>{});return c}}catch(e){}
  return serverDocs(q);
}

// Push notifications that arrive even when the app is closed
const VAPID="BLVEsI22gvoWDvH1xay7aIAA3rMhNFJHR0HkIVO8QASx_sZN34Jf-MOIyKz9yaoFoiAygOpiXT3W-MllT41MH1s";
async function pushToken(){
  if(!("Notification" in window)||!("serviceWorker" in navigator))throw new Error("This phone does not support notifications");
  if(Notification.permission==="default")await Notification.requestPermission();
  if(Notification.permission!=="granted")throw new Error("Allow notifications for this app in your phone settings");
  const {getMessaging,getToken}=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js");
  return getToken(getMessaging(app),{vapidKey:VAPID,serviceWorkerRegistration:await navigator.serviceWorker.ready});
}
// keep the phone registered, and register when the bell is tapped
if("Notification" in window&&Notification.permission==="granted")pushToken().catch(()=>{});
bell?.addEventListener("click",()=>pushToken().catch(()=>{}));
// Menu page: turn notifications on and copy this phone's test code
onAuthStateChanged(auth,user=>{
  const rows=location.pathname.endsWith("profile.html")&&document.getElementById("themeToggle")?.closest(".section");
  if(!user||!rows||document.getElementById("pushRow"))return;
  const row=document.createElement("div");row.className="row";row.id="pushRow";row.textContent="Turn on phone notifications";
  row.onclick=async()=>{
    try{
      const token=await pushToken();
      if(await window.ask("Notifications are on. Copy this phone's test code?"))await navigator.clipboard.writeText(token);
    }catch(e){alert(e.message)}
  };
  rows.prepend(row);
});
