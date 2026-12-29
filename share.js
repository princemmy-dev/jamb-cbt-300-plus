// Draws a branded picture and opens the phone's share list
export async function shareCard(big,line,text){
  if(!navigator.onLine)return alert("Connect to the internet to share.");
  const logo=new Image();logo.src="./logo.png";await logo.decode().catch(()=>{});
  const c=document.createElement("canvas");c.width=c.height=1080;const g=c.getContext("2d");
  g.fillStyle="#064E3B";g.fillRect(0,0,1080,1080);g.fillStyle="#fff";g.fillRect(60,60,960,960);
  if(logo.naturalWidth){const k=logo.naturalWidth/1024;g.drawImage(logo,60*k,260*k,920*k,420*k,210,100,660,301)}
  g.textAlign="center";g.fillStyle="#064E3B";g.font="bold 190px sans-serif";g.fillText(big,540,660,880);
  g.fillStyle="#374151";g.font="48px sans-serif";g.fillText(line,540,800,880);
  g.fillStyle="#15803D";g.font="bold 40px sans-serif";g.fillText("Practise for JAMB and WAEC",540,940);
  c.toBlob(blob=>{
    const data={title:"CBT 300+",text},file=new File([blob],"cbt300-plus.png",{type:"image/png"});
    if(navigator.canShare?.({files:[file]}))data.files=[file];
    if(navigator.share)navigator.share(data).catch(()=>{});else open("https://wa.me/?text="+encodeURIComponent(text));
  },"image/png");
}
