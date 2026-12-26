// Sends visitors who are not signed in to the login page, and handles logout
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const auth=getAuth(initializeApp({
  apiKey:"AIzaSyAQUGUvX55Dn4_jERqTTaKae74CuRkXgqY",
  authDomain:"cbt-300-plus.firebaseapp.com",
  projectId:"cbt-300-plus",
  appId:"1:749925363262:web:8d488cf23fb30a0146eb6f"
}));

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
  }catch(e){}
});

// Replaces the old logout() on profile.html
window.logout=async()=>{
  try{await signOut(auth)}
  catch(e){alert("Could not log out. Check your internet and try again.");return}
  forget(["cbt_logged_in","cbt_name","cbt_points","cbt_qdone","cbt_results","cbt_avatar"]);
  location.replace("./login.html");
};
