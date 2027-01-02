// Keeps a copy of app files on the phone so pages open fast; updates in the background
const NAME="cbt-v26";
const PAGES=["home","study","videos","guide","theory","help","test","exam","leaderboard","profile","library","pay","announcements","login"].map(p=>"./"+p+".html").concat("./","./index.html","./manifest.json","./icon-192.png","./nav.js","./live.js","./share.js","./reader.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js","./auth-guard.js","./logo.png");
// save the main screens right away
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>Promise.allSettled(PAGES.map(p=>c.add(new Request(p,{cache:"no-cache"}))))))});
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  const ours=u.origin===location.origin||u.href.startsWith("https://www.gstatic.com/firebasejs/")||u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com";
  if(r.method!=="GET"||!ours)return;
  const page=r.mode==="navigate"; // exam links differ only after "?"
  e.respondWith(caches.open(NAME).then(async cache=>{
    const saved=await cache.match(r,{ignoreSearch:page,ignoreVary:true});
    const fresh=fetch(u.origin===location.origin?new Request(r.url,{cache:"no-cache",credentials:"same-origin"}):r).then(res=>{if(res.ok||res.type==="opaque")cache.put(page?u.origin+u.pathname:r,res.clone());return res});
    // show the saved copy at once and fetch the newer one for next time
    if(saved){e.waitUntil(fresh.catch(()=>{}));return saved}
    // offline and not saved: open the home page rather than a browser error
    return page?fresh.catch(async()=>(await cache.match("./home.html"))||Response.error()):fresh;
  }));
});

// tapping a phone notification opens Alerts
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.openWindow("./announcements.html"))});

// a message sent by Firebase while the app is closed
self.addEventListener("push",e=>{
  let d={};try{d=e.data.json()}catch(x){}
  const n=d.notification||d.data||{};
  e.waitUntil(self.registration.showNotification(n.title||"CBT 300+",{body:n.body||"Open the app to see what is new.",icon:"./icon-192.png",tag:d.fcmMessageId||n.title}));
});
