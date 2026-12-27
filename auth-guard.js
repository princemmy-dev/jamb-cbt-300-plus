// Sends visitors who are not signed in to the login page, and handles logout
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getFirestore,doc,setDoc,getDoc,getDocs,collection,query,where,writeBatch,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const app=initializeApp({
  apiKey:"AIzaSyAQUGUvX55Dn4_jERqTTaKae74CuRkXgqY",
  authDomain:"cbt-300-plus.firebaseapp.com",
  projectId:"cbt-300-plus",
  appId:"1:749925363262:web:8d488cf23fb30a0146eb6f"
});
const auth=getAuth(app),db=getFirestore(app);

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
  const box=document.getElementById("slides");if(!box)return;
  let items=[];
  try{items=(await getDocs(collection(db,"banners"))).docs.map(d=>d.data()).filter(b=>!b.hidden&&b.image.startsWith("data:image/jpeg;base64,")).sort((a,b)=>(b.at?.seconds||0)-(a.at?.seconds||0))}catch(e){return}
  if(!items.length)return;
  box.replaceChildren(...items.map(b=>{const a=document.createElement("a"),img=document.createElement("img");a.className="hero";a.href=b.link;a.style.padding="0";img.src=b.image;img.alt="Announcement";img.style.cssText="width:100%;aspect-ratio:2/1;object-fit:cover;display:block";a.append(img);return a}));
  document.querySelectorAll(".dot").forEach((d,i)=>d.style.display=i<items.length&&items.length>1?"":"none");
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
