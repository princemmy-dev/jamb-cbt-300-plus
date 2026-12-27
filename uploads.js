// Uploads page for the admin panel
import {parseText,parseCSV,problem} from "./parse-questions.js";
export function uploads({db,fs,esc,box,logged,getMe,$}){
  const {collection,doc,getDocs,writeBatch,serverTimestamp,query,where}=fs;
  let kind="Questions",draft=[];
  const list=async(name,field,value)=>(await getDocs(field?query(collection(db,name),where(field,"==",value)):collection(db,name))).docs.filter(d=>!d.data().hidden);
  async function save(name,data,action){const b=writeBatch(db);b.set(doc(collection(db,name)),{...data,by:getMe(),at:serverTimestamp(),logId:logged(b,action)});await b.commit()}
  const item=(name,d,title,note)=>box('<b>'+esc(title)+'</b><small>'+esc(note)+'</small><button class="btn red" data-up="remove" data-col="'+name+'" data-id="'+esc(d.id)+'">Remove</button>');
  const input=(id,ph)=>'<input id="'+id+'" placeholder="'+ph+'">';
  const area=(id,ph)=>'<textarea id="'+id+'" rows="7" placeholder="'+ph+'"></textarea>';
  const btn=(act,label)=>'<button class="btn" data-up="'+act+'">'+label+'</button><br><br>';
  const select=(id,opts)=>'<select id="'+id+'">'+opts.map(o=>'<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>').join("")+'</select>';

  async function render(){
    let h='<div class="pills">'+["Questions","Banners","Books","Syllabus","Lesson notes","Videos"].map(k=>'<button data-up="kind" class="'+(k===kind?"on":"")+'">'+k+'</button>').join("")+'</div>';
    if(kind==="Questions"){
      const extra=(await list("subjects")).map(d=>d.data().name);
      const subs=[...new Set(["English","Maths","Physics","Chemistry","Biology","Economics","Government","CRS",...extra])].map(s=>[s,s]);
      h+=select("ex",[["JAMB","JAMB"],["WAEC","WAEC"]])+select("sub",subs)+input("ns","New subject name")+btn("subject","Add subject")
       +'<input type="file" id="file" accept=".txt,.csv,.docx">'+area("raw","Or paste questions here")+btn("split","Split into questions")+'<div id="preview"></div>';
      h+=(await list("questions")).map(d=>item("questions",d,d.data().exam+" · "+d.data().subject,d.data().items.length+" questions")).join("");
    }else if(kind==="Banners"){
      h+=box('<h3>New homepage banner</h3>Picture, best at 1200 × 600<input type="file" id="pic" accept="image/*">Opens<select id="link"><option value="./announcements.html">Announcements</option><option value="./test.html">Test</option><option value="./study.html">Study</option><option value="./pay.html">Premium</option></select>'+btn("banner","Publish banner"));
      h+=(await list("banners")).map(d=>box('<img src="'+esc(d.data().image)+'" style="width:100%;border-radius:10px" alt="Banner"><button class="btn red" data-up="remove" data-col="banners" data-id="'+esc(d.id)+'">Remove</button>')).join("");
    }else if(kind==="Books"){
      const books=await list("books"),chs=await list("chapters");
      h+=box('<h3>New book</h3>'+input("bt","Book title")+'Cover picture<input type="file" id="cover" accept="image/*">'+btn("book","Add book"));
      if(books.length)h+=box('<h3>Add a chapter</h3>'+select("bk",books.map(d=>[d.id,d.data().title]))+input("ct","Chapter title")+area("cb","Chapter content")+btn("chapter","Save chapter"));
      h+=books.map(d=>item("books",d,d.data().title,chs.filter(c=>c.data().bookId===d.id).length+" chapters")+chs.filter(c=>c.data().bookId===d.id).map(c=>item("chapters",c,"↳ "+c.data().title,"Chapter")).join("")).join("");
    }else{
      const video=kind==="Videos";
      h+=box(input("mt","Title")+input("ms","Subject")+(video?input("mu","YouTube link"):area("mb","Content"))+btn("material","Save"));
      h+=(await list("materials","type",kind)).map(d=>item("materials",d,d.data().title,d.data().subject)).join("");
    }
    return h;
  }
  function preview(){
    const bad=draft.filter(problem).length;
    $("preview").innerHTML=box('<b>'+draft.length+' questions found</b><small>'+(bad?bad+" need fixing. Correct the text and split again.":"Check them, then save.")+'</small>')
     +draft.map((q,i)=>box('<b>Question '+(i+1)+'.</b> '+esc(q.q)+'<small>'+q.o.map((o,j)=>(j===q.a?"✔ ":"")+"ABCDE"[j]+". "+esc(o)).join("<br>")+'</small>'+(problem(q)?'<small style="color:#B91C1C">'+problem(q)+'</small>':""))).join("")
     +(draft.length&&!bad?btn("savequestions","Save all questions"):"");
  }
  const val=id=>$(id).value.trim();
  const need=(...v)=>{if(v.some(x=>!x))throw new Error("Fill in every field")};
  const shrink=file=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=300;c.height=Math.min(450,300*img.height/img.width);c.getContext("2d").drawImage(img,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.75))};img.onerror=()=>no(new Error("Could not read that picture"));img.src=URL.createObjectURL(file)});

  // crops to 2:1 and shrinks so it fits in the free database
  const wide=file=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas");c.width=1200;c.height=600;const k=Math.max(1200/img.width,600/img.height);c.getContext("2d").drawImage(img,(1200-img.width*k)/2,(600-img.height*k)/2,img.width*k,img.height*k);ok(c.toDataURL("image/jpeg",.8))};img.onerror=()=>no(new Error("Could not read that picture"));img.src=URL.createObjectURL(file)});
  async function click(b,refresh){
    const act=b.dataset.up;
    if(act==="kind"){kind=b.textContent;draft=[];return refresh()}
    if(act==="split"){
      const f=$("file").files[0];let text=val("raw"),csv=false;
      if(!text&&f){
        if(/\.docx$/i.test(f.name))text=(await window.mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value;
        else{text=await f.text();csv=/\.csv$/i.test(f.name)}
      }
      need(text);draft=(csv?parseCSV:parseText)(text);return preview();
    }
    if(act==="savequestions"){if(JSON.stringify(draft).length>900000)throw new Error("Too many at once. Upload in smaller parts.");
      await save("questions",{exam:val("ex"),subject:val("sub"),items:draft},"uploaded "+draft.length+" "+val("sub")+" questions");draft=[]}
    if(act==="banner"){const f=$("pic").files[0];need(f);await save("banners",{image:await wide(f),link:val("link")},"published a banner")}
    if(act==="subject"){need(val("ns"));await save("subjects",{name:val("ns")},"added subject "+val("ns"))}
    if(act==="book"){const f=$("cover").files[0];need(val("bt"),f);await save("books",{title:val("bt"),cover:await shrink(f)},"added book "+val("bt"))}
    if(act==="chapter"){need(val("ct"),val("cb"));await save("chapters",{bookId:val("bk"),title:val("ct"),body:val("cb")},"added chapter "+val("ct"))}
    if(act==="material"){const video=kind==="Videos",body=val(video?"mu":"mb");need(val("mt"),val("ms"),body);
      if(video&&!/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(body))throw new Error("Paste a YouTube link");
      await save("materials",{type:kind,title:val("mt"),subject:val("ms"),body},"added "+kind+": "+val("mt"))}
    if(act==="remove"){if(!confirm("Remove this?"))return;const w=writeBatch(db);w.update(doc(db,b.dataset.col,b.dataset.id),{hidden:true,logId:logged(w,"removed from "+b.dataset.col)});await w.commit()}
    await refresh();
  }
  return {render,click};
}
