// One menu for every page: bottom bar on phones, left side menu on tablet and PC
(function(){
var bar=document.querySelector(".bottom");if(!bar)return;
var premium=false;try{premium=localStorage.getItem("cbt_premium")==="1"}catch(e){}
var items=[["home","Home","M3 11l9-8 9 8M5 10v11h14V10"],["study","Study","M4 5h7v15H4zM13 5h7v15h-7z"],["test","Test","M9 6h11M9 12h11M9 18h11M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"],["leaderboard","Ranks","M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M8 21h8M10 17h4"],["profile","Menu","M4 6h16M4 12h16M4 18h16"]];
var page=location.pathname.split("/").pop().replace(".html","");
var under={exam:"test",library:"study",videos:"study",guide:"study",theory:"test",help:"profile",pay:"none",announcements:"profile"};page=under[page]||page;
bar.innerHTML='<button class="nv-toggle" aria-label="Open menu">☰</button>'+items.map(function(i){
var to=i[0]==="leaderboard"&&!premium?"pay":i[0];
return '<a class="nv'+(page===i[0]?" on":"")+'" href="./'+to+'.html"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="'+i[2]+'"/></svg><span>'+i[1]+'</span></a>'}).join("");
var st=document.createElement("style");
st.textContent=".bell i{display:none}.ad .tag{flex:none}button,.mode{-webkit-user-select:none;user-select:none}"
+"body{background:#fff radial-gradient(#D5DCD8 1.5px,transparent 1.5px) 0 0/16px 16px!important}[data-theme=dark] body{background:#0F172A radial-gradient(#2A374D 1.5px,transparent 1.5px) 0 0/16px 16px!important}"
+"@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.15s}html{-webkit-tap-highlight-color:transparent;overscroll-behavior-y:none}"
+".bottom{position:fixed;left:0;right:0;bottom:0;display:flex;justify-content:space-around;padding:7px 0 8px;background:var(--card,#fff);border-top:1px solid var(--line,#eee);z-index:30}"
+".nv{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;color:#6B7280;text-decoration:none}.nv svg{pointer-events:none}.nv.on{color:#16A34A;font-weight:700}.nv-toggle{display:none}"
+"@media(min-width:768px){body{padding-left:76px!important;padding-bottom:0!important}.wrap{max-width:760px!important}"
+".bottom{top:0;right:auto;width:76px;flex-direction:column;justify-content:flex-start;gap:8px;padding:12px 8px;border-top:0;border-right:1px solid var(--line,#eee);transition:width .25s ease}"
+".nv{padding:10px 6px;border-radius:10px}.nv:hover,.nv.on{background:rgba(22,163,74,.1)}.nv-toggle{display:block;background:none;border:0;font-size:22px;cursor:pointer;color:inherit;padding:6px}"
+".bottom.open{width:25vw;box-shadow:8px 0 24px rgba(0,0,0,.12)}.bottom.open .nv{flex-direction:row;gap:12px;font-size:15px;padding:12px}}";
st.textContent+="header img{width:104px!important;height:44px!important;object-fit:cover;object-position:50% 42%}.nv-logo{display:none}"
+"@media(min-width:1024px){body{padding-left:224px!important}.wrap{max-width:900px!important}header>img{visibility:hidden}.bottom,.bottom.open{width:224px!important;box-shadow:none}.bottom .nv-toggle{display:none}.bottom .nv,.bottom.open .nv{flex-direction:row;justify-content:flex-start;gap:14px;font-size:15px;padding:13px 16px}.nv-logo{display:block;width:150px;height:64px;margin:4px auto 14px;background:url('./logo.png') -12px -47px/172px 172px no-repeat}}";
document.head.appendChild(st);
var logo=document.createElement("div");logo.className="nv-logo";logo.setAttribute("aria-label","CBT 300+");bar.prepend(logo);
bar.querySelector(".nv-toggle").onclick=function(){bar.classList.toggle("open")};
})();

// every "Loading..." message becomes a bouncing graduation cap in the middle of the screen
(function(){
var css=document.createElement("style");css.textContent=".spin{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:90;display:flex;flex-direction:column;align-items:center;pointer-events:none}"
+".spin svg{width:74px;height:74px;animation:hop 1.1s cubic-bezier(.45,0,.55,1) infinite}.spin i{display:block;width:44px;height:7px;border-radius:50%;background:rgba(6,78,59,.25);animation:shade 1.1s ease-in-out infinite}"
+".spin p{display:flex;gap:6px;margin:12px 0 0}.spin b{width:8px;height:8px;border-radius:50%;background:#16A34A;animation:dot 1s ease-in-out infinite}.spin b:nth-child(2){animation-delay:.15s}.spin b:nth-child(3){animation-delay:.3s}"
+"@keyframes hop{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-18px) rotate(-12deg)}}@keyframes shade{50%{transform:scale(.55);opacity:.4}}@keyframes dot{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.25)}}";
document.head.appendChild(css);
var art='<svg viewBox="0 0 64 64"><path d="M32 12 2 25l30 13 30-13z" fill="#0B7A45"/><path d="M15 34v11c0 5 8 9 17 9s17-4 17-9V34L32 42z" fill="#16A34A"/><path d="M56 28v18" stroke="#A3E635" stroke-width="3"/><circle cx="56" cy="49" r="4" fill="#A3E635"/></svg><i></i><p><b></b><b></b><b></b></p>';
function swap(){document.querySelectorAll("div,p").forEach(function(el){if(el.children.length||!/^Loading[^]{0,20}(\.\.\.|\u2026)$/.test(el.textContent.trim()))return;var s=document.createElement("div");s.className="spin";s.setAttribute("role","status");s.setAttribute("aria-label","Loading");s.innerHTML=art;el.replaceChildren(s)})}
swap();new MutationObserver(swap).observe(document.body,{childList:true,subtree:true});
})();
