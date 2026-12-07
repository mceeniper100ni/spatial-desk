import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const $=s=>document.querySelector(s), video=$("#camera"), canvas=$("#handCanvas"), ctx=canvas.getContext("2d");
const layer=$("#windowLayer"), radial=$("#radial"), status=$("#trackingStatus"), hint=$("#hint");
let stream=null, handTask=null, running=false, facing="environment", menuOpen=false, lastVideoTime=-1;
let lastOpen=0, pinchWas=false, dragTarget=null, lastPinch={x:0,y:0}, selected=null, drawMode=false, drawColor="#43d8ff", strokes=[], currentStroke=null;
const appDefs=[
 ["video","▶","YouTube"],["music","♫","Music"],["stocks","▥","Markets"],["weather","☀","Weather"],
 ["clock","◷","Clock"],["notes","✎","Notes"],["browser","◎","Browser"],["games","🎮","Games"],
 ["draw","✚","Draw"],["settings","⚙","Settings"],["files","▤","Files"],["close","×","Close"]
];
function resizeCanvas(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
addEventListener("resize",resizeCanvas);resizeCanvas();
function showMenu(){menuOpen=true;radial.classList.remove("hidden");radial.innerHTML="";
 const r=radial.getBoundingClientRect(),cx=140,cy=140;
 appDefs.forEach((a,i)=>{let ang=(-Math.PI/2)+(i*Math.PI*2/appDefs.length),x=cx+108*Math.cos(ang)-21.5,y=cy+108*Math.sin(ang)-21.5;
 let b=document.createElement("button");b.className="radial-btn";b.textContent=a[1];b.title=a[2];b.style.left=x+"px";b.style.top=y+"px";b.style.background=["#e94b54","#239f70","#2b78d8","#ff9b24","#e8498f","#697b91","#19a5bd","#7847df","#d39a19","#586779","#f0781c","#242936"][i];
 b.addEventListener("click",()=>runApp(a[0]));radial.append(b)});
}
function hideMenu(){menuOpen=false;radial.classList.add("hidden")}
$("#menuToggle").onclick=()=>menuOpen?hideMenu():showMenu();
function makeWindow(type,title,html){
 let el=document.createElement("section");el.className="app-window";el.dataset.type=type;el.style.left=(8+Math.random()*20)+"%";el.style.top=(18+Math.random()*24)+"%";
 el.innerHTML=`<div class="window-head"><span>${title}</span><div class="actions"><button data-act="min">−</button><button data-act="close">×</button></div></div><div class="window-body">${html}</div>`;
 layer.append(el);selectWindow(el);
 el.querySelector('[data-act="close"]').onclick=()=>el.remove();
 el.querySelector('[data-act="min"]').onclick=()=>{let body=el.querySelector(".window-body");body.classList.toggle("hidden");el.style.height=body.classList.contains("hidden")?"36px":"300px"};
 el.addEventListener("pointerdown",()=>selectWindow(el));return el;
}
function selectWindow(el){document.querySelectorAll(".app-window").forEach(w=>w.classList.remove("selected"));selected=el;el.classList.add("selected");el.style.zIndex=String(Date.now()%100000)}
function runApp(type){
 hideMenu();let existing=[...document.querySelectorAll(".app-window")].find(w=>w.dataset.type===type);if(existing){selectWindow(existing);return}
 let content="";
 if(type==="video")content=`<iframe src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
 else if(type==="music")content=`<div class="placeholder"><div style="font-size:42px">♫</div><b>Music player</b><p>Open Spotify in a browser or use its official app. Embedded playback may require login and may be restricted.</p><button onclick="window.open('https://open.spotify.com','_blank')">OPEN SPOTIFY</button></div>`;
 else if(type==="stocks")content=`<iframe src="https://www.tradingview.com/widgetembed/?symbol=NSE%3ANIFTY&interval=60&hidesidetoolbar=1&symboledit=1&saveimage=1&toolbarbg=101522&theme=dark&style=1&timezone=Asia%2FKolkata" allowfullscreen></iframe>`;
 else if(type==="weather")content=`<div class="placeholder"><div class="weather-temp" id="weatherTemp">--°</div><b id="weatherDesc">Weather</b><p id="weatherPlace">Getting local forecast…</p></div>`;
 else if(type==="clock")content=`<div class="placeholder"><div class="bigtime" id="clockTime">--:--</div><b id="clockDate"></b><p>Local device time</p></div>`;
 else if(type==="draw") {drawMode=true;$("#drawTools").classList.remove("hidden");content=`<div class="placeholder"><b>Draw mode enabled</b><p>Pinch and move your index finger to annotate the camera view.</p></div>`}
 else if(type==="notes")content=`<textarea style="width:100%;height:100%;background:#111827;color:white;border:1px solid #ffffff30;border-radius:10px;padding:10px" placeholder="Write a note…"></textarea>`;
 else if(type==="browser")content=`<div class="placeholder"><div style="font-size:35px">◎</div><b>Web browser</b><button onclick="window.open('https://www.google.com','_blank')">OPEN GOOGLE</button></div>`;
 else if(type==="games")content=`<div class="placeholder"><div style="font-size:40px">🎮</div><b>Games</b><p>Launch a web game in your browser.</p><button onclick="window.open('https://poki.com','_blank')">OPEN GAMES</button></div>`;
 else if(type==="files")content=`<div class="placeholder"><b>Phone files</b><p>Use Android's file picker or Files app. Browser sandbox cannot browse all phone storage.</p><button onclick="window.open('content://com.android.externalstorage.documents/document/primary%3A','_self')">OPEN FILES</button></div>`;
 else if(type==="settings")content=`<div class="placeholder"><b>Gesture settings</b><p>Keep camera 0.5–1.5 m from your hand. Use bright, even lighting.</p><label><input type="checkbox" id="mirrorToggle"> Mirror camera preview</label><p>Gesture controls are experimental.</p></div>`;
 else if(type==="close"){document.querySelectorAll(".app-window").forEach(w=>w.remove());return}
 let el=makeWindow(type,appDefs.find(a=>a[0]===type)?.[2]||type,content);
 if(type==="clock"){let tick=()=>{let d=new Date();let t=el.querySelector("#clockTime");if(t)t.textContent=d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});let dt=el.querySelector("#clockDate");if(dt)dt.textContent=d.toLocaleDateString([], {weekday:"long",day:"numeric",month:"short"})};tick();setInterval(tick,1000)}
 if(type==="weather")getWeather(el);
}
async function getWeather(el){try{let p=await new Promise((res,rej)=>navigator.geolocation.getCurrentPosition(res,rej,{timeout:8000}));let u=`https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&current=temperature_2m,weather_code&timezone=auto`;let d=await(await fetch(u)).json();let temp=el.querySelector("#weatherTemp"),desc=el.querySelector("#weatherDesc"),place=el.querySelector("#weatherPlace");if(temp)temp.textContent=Math.round(d.current.temperature_2m)+"°C";if(desc)desc.textContent=weatherText(d.current.weather_code);if(place)place.textContent="Current local conditions"}catch(e){let p=el.querySelector("#weatherPlace");if(p)p.textContent="Allow location permission to load weather."}}
function weatherText(c){return c===0?"Clear sky":c<4?"Partly cloudy":c<50?"Fog / mist":c<70?"Rain":c<80?"Snow":"Showers / storm"}
$("#startCamera").onclick=startCamera;$("#flipCamera").onclick=async()=>{facing=facing==="environment"?"user":"environment";if(running){stopCamera();await startCamera()}};
$("#helpButton").onclick=()=>$("#help").classList.toggle("hidden");document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$("#"+b.dataset.close).classList.add("hidden"));
async function startCamera(){try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:facing,width:{ideal:1280},height:{ideal:720}}});video.srcObject=stream;video.style.display="block";await video.play();hint.classList.add("hidden");$("#startCamera").textContent="CAMERA ON";running=true;status.textContent="Loading hand tracking…";
 const vision=await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
 handTask=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:"https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",delegate:"GPU"},runningMode:"VIDEO",numHands:2});
 status.textContent="Hand tracking ready";requestAnimationFrame(loop);
 }catch(e){status.textContent="Camera / tracking error";hint.classList.remove("hidden");hint.textContent="Could not start camera or hand tracking. Use Chrome, allow camera permission and open this app over HTTPS. "+e.message}}
function stopCamera(){running=false;if(stream)stream.getTracks().forEach(t=>t.stop());video.style.display="none";$("#startCamera").textContent="START CAMERA";status.textContent="Camera off"}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function loop(){if(!running)return; if(video.currentTime!==lastVideoTime&&handTask){lastVideoTime=video.currentTime;let res=handTask.detectForVideo(video,performance.now());processHands(res)}requestAnimationFrame(loop)}
function processHands(res){ctx.clearRect(0,0,innerWidth,innerHeight);let hands=res.landmarks||[];status.textContent=hands.length?`${hands.length} hand${hands.length>1?"s":""} detected`:"Show your hand";
 hands.forEach(lm=>drawHand(lm));if(!hands.length){pinchWas=false;dragTarget=null;return}
 const h=hands[0],thumb=h[4],index=h[8],palm=h[0],x=(index.x)*innerWidth,y=index.y*innerHeight,pinch=dist(thumb,index)<.055;
 const open=dist(h[8],h[0])>.23&&dist(h[12],h[0])>.23&&dist(h[16],h[0])>.21&&dist(h[20],h[0])>.19;
 if(open&&!pinch&&Date.now()-lastOpen>1100){lastOpen=Date.now();menuOpen?hideMenu():showMenu()}
 if(pinch&&!pinchWas){let target=document.elementFromPoint(x,y);if(target?.closest(".radial-btn"))target.click();else{let w=target?.closest(".app-window");if(w){selectWindow(w);dragTarget=w;lastPinch={x,y}}else if(drawMode){currentStroke=[];strokes.push(currentStroke)}}}
 if(pinch&&pinchWas&&dragTarget){let dx=x-lastPinch.x,dy=y-lastPinch.y;dragTarget.style.left=(dragTarget.offsetLeft+dx)+"px";dragTarget.style.top=(dragTarget.offsetTop+dy)+"px";lastPinch={x,y}}
 if(pinch&&pinchWas&&drawMode&&currentStroke){currentStroke.push({x,y});drawStrokes()}
 if(!pinch&&pinchWas){dragTarget=null;currentStroke=null}
 pinchWas=pinch;
 if(hands.length>1&&selected){let d=dist(hands[0][4],hands[1][4]);if(!window._twoStart)window._twoStart={d,w:selected.offsetWidth,h:selected.offsetHeight};let s=Math.max(.65,Math.min(1.8,d/(window._twoStart.d||d)));selected.style.width=Math.max(210,window._twoStart.w*s)+"px";selected.style.height=Math.max(170,window._twoStart.h*s)+"px"}else window._twoStart=null;
}
function drawHand(lm){const links=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];ctx.strokeStyle="#eaf7ff";ctx.lineWidth=2;links.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(lm[a].x*innerWidth,lm[a].y*innerHeight);ctx.lineTo(lm[b].x*innerWidth,lm[b].y*innerHeight);ctx.stroke()});lm.forEach((p,i)=>{ctx.beginPath();ctx.fillStyle=i===8?"#44dcff":"#ffffff";ctx.arc(p.x*innerWidth,p.y*innerHeight, i===8?5:2.5,0,Math.PI*2);ctx.fill()})}
$("#drawTools").querySelectorAll("[data-color]").forEach(b=>b.onclick=()=>drawColor=b.dataset.color);
$("#undoDraw").onclick=()=>{strokes.pop();drawStrokes()};$("#clearDraw").onclick=()=>{strokes=[];drawStrokes()};$("#finishDraw").onclick=()=>{drawMode=false;$("#drawTools").classList.add("hidden");currentStroke=null};
function drawStrokes(){ctx.clearRect(0,0,innerWidth,innerHeight);for(const s of strokes){ctx.beginPath();ctx.strokeStyle=drawColor;ctx.lineWidth=4;ctx.lineCap="round";s.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}}
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
