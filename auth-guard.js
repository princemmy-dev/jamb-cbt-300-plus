// Sends visitors who are not signed in to the login page, and handles logout
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getFirestore,doc,setDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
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
