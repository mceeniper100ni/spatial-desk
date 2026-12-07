import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

const video=document.querySelector("#camera"), canvas=document.querySelector("#overlay"), ctx=canvas.getContext("2d");
const statusEl=document.querySelector("#status"), cursor=document.querySelector("#cursor"), radial=document.querySelector("#radial");
const welcome=document.querySelector("#welcome"), toastEl=document.querySelector("#toast");
let landmarker=null, stream=null, running=false, lastVideoTime=-1, pinchWas=false, openPalmSince=0, palmLatched=false, lastMenuToggle=0, activeDrag=null, selectedWindow=null, twoHandBase=null, toastTimer=null;

function toast(msg){toastEl.textContent=msg;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),1800)}
function resize(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
addEventListener("resize",resize);resize();

async function start(){
 try{
  statusEl.textContent="Loading hand tracking…";
  if(!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access needs HTTPS. Open the GitHub Pages https link.");
  const vision=await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
  const model="https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
  try{landmarker=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:model,delegate:"GPU"},runningMode:"VIDEO",numHands:2});}
  catch(gpuError){console.warn("GPU delegate unavailable; trying CPU",gpuError);landmarker=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:model,delegate:"CPU"},runningMode:"VIDEO",numHands:2});}
  stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}}});
  video.srcObject=stream;await video.play();running=true;welcome.classList.add("hidden");cursor.style.display="block";statusEl.textContent="Hand control active";toast("Show one hand to the camera");requestAnimationFrame(loop);
 }catch(e){statusEl.textContent="Could not start";toast(e.message||"Camera or hand tracking failed");console.error(e)}
}
document.querySelector("#startBtn").onclick=start;document.querySelector("#startBig").onclick=start;
document.querySelector("#helpBtn").onclick=()=>document.querySelector("#helpDialog").showModal();
document.querySelector("#closeHelp").onclick=()=>document.querySelector("#helpDialog").close();

function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function fingerUp(lm,tip,pip){return lm[tip].y<lm[pip].y}
function palmOpen(lm){return fingerUp(lm,8,6)&&fingerUp(lm,12,10)&&fingerUp(lm,16,14)&&fingerUp(lm,20,18)}
function screenPoint(lm){return {x:(1-lm[8].x)*innerWidth,y:lm[8].y*innerHeight}}
function updateCursor(p,pinching){cursor.style.left=p.x+"px";cursor.style.top=p.y+"px";cursor.classList.toggle("pinching",pinching)}
function hit(p){return document.elementFromPoint(p.x,p.y)}
function startPinch(p){
 const el=hit(p);
 const head=el?.closest(".window-head");
 if(head){const win=head.closest(".window");selectedWindow=win;const r=win.getBoundingClientRect();activeDrag={win,dx:p.x-r.left,dy:p.y-r.top};}
 else {activeDrag=null;}
}
function movePinch(p){
 if(activeDrag){const r=activeDrag.win.getBoundingClientRect();let x=Math.max(4,Math.min(innerWidth-r.width-4,p.x-activeDrag.dx));let y=Math.max(64,Math.min(innerHeight-r.height-4,p.y-activeDrag.dy));activeDrag.win.style.left=x+"px";activeDrag.win.style.top=y+"px";}
}
function endPinch(p){
 if(activeDrag){activeDrag=null;return}
 const el=hit(p);if(!el)return;
 const btn=el.closest("button");if(btn){btn.click();return}
 const clickable=el.closest("a,[role=button]");if(clickable)clickable.click();
}
function toggleMenu(){if(Date.now()-lastMenuToggle<1000)return;lastMenuToggle=Date.now();radial.classList.toggle("hidden");toast(radial.classList.contains("hidden")?"Menu closed":"Menu opened")}
function loop(){
 if(!running)return;
 if(video.currentTime!==lastVideoTime){
  lastVideoTime=video.currentTime;
  const result=landmarker.detectForVideo(video,performance.now());
  ctx.clearRect(0,0,innerWidth,innerHeight);
  const hands=result.landmarks||[];
  if(hands.length){
   const lm=hands[0],p=screenPoint(lm),pinching=dist(lm[4],lm[8])<0.055,open=palmOpen(lm);
   updateCursor(p,pinching);
   // Draw hand skeleton as a simple fingertip marker and palm dot.
   ctx.fillStyle="#62eaff";ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fill();
   if(pinching&&!pinchWas)startPinch(p);
   if(pinching)movePinch(p);
   if(!pinching&&pinchWas)endPinch(p);
   pinchWas=pinching;
   if(open){if(!openPalmSince)openPalmSince=performance.now();if(performance.now()-openPalmSince>650)toggleMenu();}
   else openPalmSince=0;
   if(hands.length===2){
    const a=screenPoint(hands[0]),b=screenPoint(hands[1]),span=Math.hypot(a.x-b.x,a.y-b.y);
    const bothPinch=dist(hands[0][4],hands[0][8])<.055&&dist(hands[1][4],hands[1][8])<.055;
    if(bothPinch&&selectedWindow){if(!twoHandBase)twoHandBase={span,width:selectedWindow.getBoundingClientRect().width};let w=Math.max(220,Math.min(innerWidth*.92,twoHandBase.width*span/twoHandBase.span));selectedWindow.style.width=w+"px";}
    else twoHandBase=null;
   }else twoHandBase=null;
   statusEl.textContent=hands.length===2?"2 hands detected":"1 hand detected";
  }else{cursor.style.display="none";statusEl.textContent="Show your hand";pinchWas=false;openPalmSince=0;activeDrag=null;twoHandBase=null}
 }
 requestAnimationFrame(loop);
}

document.querySelectorAll("[data-app]").forEach(b=>b.addEventListener("click",()=>{radial.classList.add("hidden");openApp(b.dataset.app)}));
function makeWindow(title,html){
 const win=document.createElement("section");win.className="window";win.style.left=(8+Math.random()*22)+"%";win.style.top=(13+Math.random()*22)+"%";
 win.innerHTML=`<div class="window-head"><b>${title}</b><button aria-label="Close">×</button></div><div class="window-body">${html}</div>`;
 win.querySelector(".window-head button").onclick=()=>win.remove();
 document.querySelector("#desktop").append(win);selectedWindow=win;return win;
}
function openApp(name){
 const apps={
 notes:["Notes",'<textarea placeholder="Write something…"></textarea>'],
 clock:["Clock",`<h1 id="clockFace">--:--:--</h1><p>Local device time</p>`],
 browser:["Web launcher",'<p>Open a website in a new tab:</p><input id="webUrl" placeholder="https://example.com"><button id="goWeb">Open website</button>'],
 youtube:["YouTube",'<p>Open YouTube in a new tab. Some videos block embedding inside apps.</p><button id="ytGo">Open YouTube</button>'],
 weather:["Weather",'<p>Weather needs your location permission and an internet connection.</p><button id="weatherGo">Get local weather</button><div id="weatherResult"></div>'],
 help:["Hand gestures",'<p><b>Point:</b> index finger moves the cursor.</p><p><b>Pinch:</b> thumb and index finger click.</p><p><b>Grab:</b> pinch a title bar and move.</p><p><b>Open palm:</b> toggles menu.</p><p><b>Two-hand pinch:</b> experimental resize.</p>']
 };
 const [title,html]=apps[name]||apps.help;const w=makeWindow(title,html);
 if(name==="clock"){const face=w.querySelector("#clockFace");const tick=()=>{if(!face.isConnected)return;face.textContent=new Date().toLocaleTimeString();setTimeout(tick,500)};tick()}
 if(name==="browser")w.querySelector("#goWeb").onclick=()=>{let u=w.querySelector("#webUrl").value.trim();if(u&&!/^https?:\/\//i.test(u))u="https://"+u;if(u)window.open(u,"_blank","noopener")}
 if(name==="youtube")w.querySelector("#ytGo").onclick=()=>window.open("https://www.youtube.com/","_blank","noopener");
 if(name==="weather")w.querySelector("#weatherGo").onclick=async()=>{const out=w.querySelector("#weatherResult");out.textContent="Finding location…";try{const pos=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(res,rej,{timeout:10000}));const {latitude,longitude}=pos.coords;const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m`);const d=await r.json();out.textContent=`${d.current.temperature_2m}°C · feels ${d.current.apparent_temperature}°C · humidity ${d.current.relative_humidity_2m}% · wind ${d.current.wind_speed_10m} km/h`}catch(e){out.textContent="Could not get weather: "+e.message}}
}
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
