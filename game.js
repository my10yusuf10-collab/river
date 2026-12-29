(()=>{"use strict";
const canvas=document.querySelector("#game"),ctx=canvas.getContext("webgl",{antialias:true,alpha:false})||canvas.getContext("experimental-webgl");
const $=s=>document.querySelector(s),home=$("#home"),settings=$("#settings"),pause=$("#pause"),controls=$("#controls");
let selected="mahakam",running=false,paused=false,last=0,elapsed=0,distance=0,score=0,speed=24,lane=0,targetLane=0,hitTimer=0,objects=[],particles=[],quality="medium",maxFPS=60,boatType="traditional",settingsData={};
const maps={mahakam:{name:"Mahakam",water:[.035,.25,.24],sky:[.39,.58,.53],trees:["#214b35","#376345","#183e30"],bank:"#6d5938",river:"Sungai Mahakam"},kapuas:{name:"Kapuas",water:[.055,.29,.34],sky:[.46,.62,.66],trees:["#244c40","#52745a","#1e403a"],bank:"#88734c",river:"Sungai Kapuas"},kahayan:{name:"Kahayan",water:[.08,.28,.22],sky:[.54,.58,.40],trees:["#29482c","#56663b","#183922"],bank:"#8a7048",river:"Sungai Kahayan"}};
function resize(){let dpr=Math.min(devicePixelRatio||1,quality==="high"?2:1.35);canvas.width=Math.floor(innerWidth*dpr);canvas.height=Math.floor(innerHeight*dpr);glViewport();}let gl=ctx;function glViewport(){if(gl)gl.viewport(0,0,canvas.width,canvas.height)}addEventListener("resize",resize);
const vs=`attribute vec3 p;attribute vec3 c;uniform float time;uniform vec2 res;varying vec3 v;void main(){vec3 q=p;q.y+=sin(q.x*3.0+time*.7)*.012;gl_Position=vec4(q,1.);v=c;}`;const fs=`precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}`;
let program=null,buf=null,colbuf=null;
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s}
function initGL(){if(!gl)return;program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);gl.useProgram(program);buf=gl.createBuffer();colbuf=gl.createBuffer();gl.enable(gl.DEPTH_TEST);gl.clearColor(.03,.12,.14,1)}
function drawTri(vertices,colors){if(!gl||!program)return;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STREAM_DRAW);let a=gl.getAttribLocation(program,"p");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,colbuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(colors),gl.STREAM_DRAW);let b=gl.getAttribLocation(program,"c");gl.enableVertexAttribArray(b);gl.vertexAttribPointer(b,3,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,vertices.length/3)}
function triangle(v,c){drawTri(v,c)}
function render3D(dt){if(!gl){fallback2D();return}let m=maps[selected],t=elapsed;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(gl.getUniformLocation(program,"time"),t);
 // distant sky / forest silhouettes
 triangle([-1,-.05,-.8,1,-.05,-.8,-1,1,-.8, 1,-.05,-.8,1,1,-.8,-1,1,-.8],[...m.sky,...m.sky,...m.sky,...m.sky,...m.sky,...m.sky]);
 // banks
 triangle([-1,-1,-.3,-.57,-1,-.3,-1,.5,-.3,-.57,-1,-.3,-.57,.5,-.3,-1,.5,-.3],[...Array(6).fill(0).flatMap(()=>[.26,.22,.13])]);
 triangle([.57,-1,-.3,1,-1,-.3,1,.5,-.3,.57,-1,-.3,1,.5,-.3,.57,.5,-.3],[...Array(6).fill(0).flatMap(()=>[.24,.2,.12])]);
 // river tapered perspective
 let w0=.58,w1=.12;
 triangle([-w0,-1,0,w0,-1,0,-w1,1,0,w0,-1,0,w1,1,0,-w1,1,0],[...Array(6).fill(0).flatMap((_,i)=>i%3===0?m.water:[m.water[0]*1.2,m.water[1]*1.15,m.water[2]*1.12])]);
 // stylized moving wave streaks
 let waveV=[],waveC=[];for(let i=0;i<22;i++){let y=((i/22*2+(t*.28)%2)-1),w=.5*(1-(y+1)/2)+.08,x=Math.sin(i*7.7+t*.4)*w*.7;waveV.push(x-.012,y,0.015,x+.012,y+.015,0.015,x+.045,y-.02,0.015);waveC.push(.3,.57,.54,.38,.68,.63,.27,.5,.49)}triangle(waveV,waveC);
 // trees and rocks pseudo 3D layered cones
 for(let i=0;i<20;i++){let z=((i/20*2+(t*.12)%2)-1),side=i%2?1:-1,x=side*(.66+(i%4)*.075)*(1-(z+1)*.25),y=z*.78;let s=.09*(1-(z+1)*.34);let green=m.trees[i%3];let rgb=hex(green);triangle([x-s,y-s,-.12,x+s,y-s,-.12,x,y+s*1.8,-.12],[...rgb,...rgb,...rgb]);triangle([x-s*.5,y-s*.5,-.1,x+s*.5,y-s*.5,-.1,x,y+s*1.2,-.1],[...rgb.map(a=>a*1.18),...rgb.map(a=>a*1.18),...rgb.map(a=>a*1.18)])}
 // boat hull, bow and deck in 3D perspective
 let bx=lane*.33,by=-.48;
 let wood=[.48,.25,.12],wood2=[.68,.4,.2],dark=[.2,.1,.055];
 triangle([bx-.22,by-.08,.35,bx+.22,by-.08,.35,bx-.13,by+.26,.35,bx+.22,by-.08,.35,bx+.13,by+.26,.35,bx-.13,by+.26,.35],[...wood,...wood,...wood2,...wood,...wood2,...wood2]);
 triangle([bx-.16,by-.03,.37,bx+.16,by-.03,.37,bx,by+.22,.37,...[]],[...wood2,...wood2,...wood]);
 // seat/deck accent
 triangle([bx-.11,by-.03,.39,bx+.11,by-.03,.39,bx+.09,by+.03,.39,bx-.11,by-.03,.39,bx+.09,by+.03,.39,bx-.09,by+.03,.39],[...dark,...dark,...wood,...dark,...wood,...wood]);
 // bow highlight
 triangle([bx-.03,by+.19,.4,bx+.03,by+.19,.4,bx,by+.28,.4],[.85,.65,.35,.85,.65,.35,.95,.8,.52]);
 // splash particles
 if(settingsData.effects!=="off"){for(let i=0;i<Math.min(particles.length,60);i++){let p=particles[i];let x=p.x,y=p.y;triangle([x-.009,y-.01,.22,x+.009,y-.01,.22,x,y+.02,.22],[.55,.82,.8,.55,.82,.8,.85,.94,.86])}}
}
function hex(h){return [parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]}
function fallback2D(){let c=canvas.getContext("2d");if(!c)return;let w=canvas.width,h=canvas.height,m=maps[selected];c.fillStyle="#789b83";c.fillRect(0,0,w,h);c.fillStyle="#183e30";c.fillRect(0,0,w*.2,h);c.fillRect(w*.8,0,w*.2,h);c.fillStyle="#246b68";c.beginPath();c.moveTo(w*.2,0);c.lineTo(w*.8,0);c.lineTo(w*.62,h);c.lineTo(w*.38,h);c.fill();c.fillStyle="#7c4b2b";c.beginPath();let x=w*(.5+lane*.15);c.moveTo(x-w*.09,h*.76);c.lineTo(x+w*.09,h*.76);c.lineTo(x+w*.055,h*.91);c.lineTo(x-w*.055,h*.91);c.fill()}
function spawn(){let type=Math.random()<.58?"log":"rock";objects.push({x:(Math.random()-.5)*.8,y:1.2,type,z:0})}
function update(dt){elapsed+=dt;distance+=speed*dt/3.6;score+=Math.floor(dt*8);speed=Math.min(58,24+elapsed*.25);if(Math.random()<dt*.7)spawn();objects.forEach(o=>{o.y-=dt*(.36+speed/110);o.z+=dt;if(o.y<-.58&&o.y>-.9&&Math.abs(o.x-lane*.42)<.22&&!hitTimer){hitTimer=1.2;speed=Math.max(8,speed*.52);score=Math.max(0,score-80);if(settingsData.vibration!=="false"&&navigator.vibrate)navigator.vibrate(160);play("hit")}});objects=objects.filter(o=>o.y>-.95);if(Math.random()<dt*10)particles.push({x:lane*.32+(Math.random()-.5)*.3,y:-.5-Math.random()*.1,life:.5});particles.forEach(p=>{p.y-=dt*.5;p.life-=dt});particles=particles.filter(p=>p.life>0);if(hitTimer>0){hitTimer-=dt;$("#crash").classList.remove("hidden")}else $("#crash").classList.add("hidden");lane+=(targetLane-lane)*Math.min(1,dt*4);$("#distance").textContent=Math.floor(distance)+" m";$("#speed").textContent=Math.round(speed)+" km/j";$("#score").textContent=score+" pts"}
function frame(ts){requestAnimationFrame(frame);if(!running||paused)return;if(!last)last=ts;let dt=Math.min((ts-last)/1000,.04);last=ts;if(ts%(1000/maxFPS)<16){update(dt);render3D(dt)}}
function play(name){if(settingsData.sound==="false")return;let a=new Audio("assets/audio/"+name+".wav");a.volume=.35;a.play().catch(()=>{})}
let ambience=null;function audioOn(){if(settingsData.sound==="false")return;if(!ambience){ambience=new Audio("assets/audio/river_ambience.wav");ambience.loop=true;ambience.volume=.22}ambience.play().catch(()=>{})}
function start(){home.classList.add("hidden");settings.classList.add("hidden");pause.classList.add("hidden");controls.classList.remove("hidden");running=true;paused=false;elapsed=0;distance=0;score=0;speed=24;lane=targetLane=0;objects=[];particles=[];last=0;audioOn();try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock("landscape").catch(()=>{})}catch(e){}}
function pauseGame(){paused=true;pause.classList.remove("hidden")}
$("#start").onclick=start;$("#settingsHome").onclick=()=>{home.classList.add("hidden");settings.classList.remove("hidden")};$("#closeSettings").onclick=()=>{settings.classList.add("hidden");home.classList.remove("hidden")};$("#saveSettings").onclick=()=>{readSettings();settings.classList.add("hidden");home.classList.remove("hidden");resize()};$("#pauseBtn").onclick=pauseGame;$("#resume").onclick=()=>{pause.classList.add("hidden");paused=false;last=0};$("#restart").onclick=start;$("#menu").onclick=()=>{running=false;paused=false;pause.classList.add("hidden");controls.classList.add("hidden");home.classList.remove("hidden")};
document.querySelectorAll(".map").forEach(b=>b.onclick=()=>{document.querySelectorAll(".map").forEach(x=>x.classList.remove("active"));b.classList.add("active");selected=b.dataset.map});
function steer(v){targetLane=Math.max(-1,Math.min(1,targetLane+v));play("splash")}
$("#left").onpointerdown=e=>{e.preventDefault();steer(-.7)};$("#right").onpointerdown=e=>{e.preventDefault();steer(.7)};
let sx=null;canvas.addEventListener("pointerdown",e=>{if(!running||paused||settingsData.control==="buttons")return;sx=e.clientX});canvas.addEventListener("pointerup",e=>{if(sx===null)return;let d=e.clientX-sx;if(Math.abs(d)>15)steer(d>0?.65:-.65);sx=null});
function readSettings(){settingsData={quality:$("#quality").value,fps:$("#fps").value,language:$("#language").value,boat:$("#boat").value,control:$("#control").value,effects:$("#effects").value,sound:$("#sound").checked?"true":"false",vibration:$("#vibration").checked?"true":"false",shadows:$("#shadows").checked?"true":"false",camera:$("#camera").checked?"true":"false"};quality=settingsData.quality;maxFPS=+settingsData.fps;boatType=settingsData.boat;localStorage.setItem("rrsettings",JSON.stringify(settingsData));}
try{let old=JSON.parse(localStorage.getItem("rrsettings")||"{}");Object.entries(old).forEach(([k,v])=>{let el=$("#"+k);if(el){if(el.type==="checkbox")el.checked=v==="true";else el.value=v}})}catch(e){}readSettings();resize();initGL();requestAnimationFrame(frame);
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();