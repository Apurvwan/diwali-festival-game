'use strict';
const canvas=document.getElementById('gameCanvas'),ctx=canvas.getContext('2d');
const W=canvas.width,H=canvas.height;
const $=id=>document.getElementById(id);
let state='menu',levelIndex=0,score=0,oil=0,timeLeft=90,elapsed=0,litCount=0,particles=[],keys={},lastTime=0,raf=0,soundOn=true,audioCtx=null;
const player={x:76,y:455,speed:245,dir:1,step:0};
const levels=[
 {name:'Village Entrance',time:90,lamps:[[170,466],[335,466],[500,466],[665,466],[830,466]],drops:[[115,390],[270,425],[430,385],[590,425],[760,390]],wind:{x:465,y:345,speed:82}},
 {name:'Festival Street',time:100,lamps:[[145,466],[310,466],[475,466],[640,466],[805,466]],drops:[[100,385],[245,420],[390,385],[540,420],[700,385],[865,420]],wind:{x:420,y:345,speed:115}},
 {name:'Grand Diwali Night',time:115,lamps:[[125,466],[270,466],[415,466],[560,466],[705,466],[850,466]],drops:[[90,390],[215,420],[345,385],[475,420],[610,385],[745,420],[875,385]],wind:{x:360,y:345,speed:145}}
];
let lamps=[],drops=[],wind={},fireworks=[],fireworkClock=0;
function setText(id,value){const el=$(id);if(el)el.textContent=value;}
function loadLevel(){const l=levels[levelIndex];timeLeft=l.time;oil=0;litCount=0;lamps=l.lamps.map(([x,y])=>({x,y,lit:false}));drops=l.drops.map(([x,y])=>({x,y,taken:false,phase:Math.random()*6}));wind={x:l.wind.x,y:l.wind.y,speed:l.wind.speed,dir:1};player.x=75;player.y=455;particles=[];fireworks=[];fireworkClock=0;updateHUD();}
function updateHUD(){setText('score',String(score).padStart(4,'0'));setText('level',`${String(levelIndex+1).padStart(2,'0')} / 03`);setText('oil',oil);setText('timer',Math.ceil(timeLeft));setText('progress',`${litCount} / ${lamps.length}`);const f=$('progressFill');if(f)f.style.width=(lamps.length?litCount/lamps.length*100:0)+'%';}
function showOverlay(title,copy,button='PLAY AGAIN',isEnd=false){$('overlay').classList.remove('hidden');setText('overlayTitle',title);setText('overlayText',copy);$('mainButton').innerHTML=button+' <span>→</span>';}
function hideOverlay(){$('overlay').classList.add('hidden');}
function setPauseButton(){const b=$('pauseButton');if(b){b.disabled=!['playing','paused'].includes(state);b.textContent=state==='paused'?'▶ RESUME':'Ⅱ PAUSE';}}
function togglePause(){if(state==='playing'){state='paused';$('pauseVeil').classList.remove('hidden');setPauseButton();cancelAnimationFrame(raf);draw();}else if(state==='paused'){state='playing';$('pauseVeil').classList.add('hidden');setPauseButton();lastTime=performance.now();raf=requestAnimationFrame(loop);}}
function startGame(){score=0;levelIndex=0;elapsed=0;loadLevel();state='playing';hideOverlay();$('pauseVeil').classList.add('hidden');setPauseButton();lastTime=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);}
function finishLevel(){setPauseButton();score+=Math.ceil(timeLeft)*5;if(levelIndex===levels.length-1){state='won';showOverlay('THE VILLAGE SHINES','You brought light back to every corner. Happy Diwali!\nFINAL SCORE: '+score,'PLAY AGAIN',true);}else{state='between';showOverlay('CHAPTER COMPLETE',levels[levelIndex].name+' is glowing. Get ready for the next street.\nSCORE: '+score,'CONTINUE');}}
function gameOver(){state='over';setPauseButton();showOverlay('THE NIGHT FADES','The diyas need more time. Gather oil and try once more.\nSCORE: '+score,'TRY AGAIN');}
function instructions(){showOverlay('HOW TO PLAY','Move with WASD or arrow keys. Collect golden oil orbs, stand near an unlit diya and press E or SPACE. Avoid the moving gust. Light every diya before the timer ends.','START ADVENTURE');$('mainButton').onclick=startGame;}
function sound(freq=520){if(!soundOn)return;try{audioCtx??=new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.045,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.16);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.17);}catch(e){}}
function interact(){if(state!=='playing')return;let nearest=null,dist=66;for(const l of lamps){const d=Math.hypot(player.x-l.x,player.y-l.y);if(!l.lit&&d<dist){nearest=l;dist=d;}}if(!nearest)return;if(oil<1){setText('message','YOU NEED AN OIL FLASK — FIND THE GOLDEN ORBS.');sound(170);return;}oil--;nearest.lit=true;litCount++;score+=100;burst(nearest.x,nearest.y-15,'gold',30);sound(740);updateHUD();setText('message','A NEW LIGHT RETURNS TO THE VILLAGE.');if(litCount===lamps.length)setTimeout(()=>{if(state==='playing')finishLevel();},750);}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='p'||k==='escape'){e.preventDefault();if(state==='playing'||state==='paused')togglePause();return;}keys[k]=true;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if((k==='e'||e.code==='Space')&&!e.repeat)interact();});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key.toLowerCase();b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false));});$('interactButton').addEventListener('click',interact);$('mainButton').onclick=startGame;$('helpButton').onclick=instructions;$('pauseButton').onclick=togglePause;$('soundButton').onclick=()=>{soundOn=!soundOn;setText('soundButton',soundOn?'♫':'♪');};
function loop(now){const dt=Math.min((now-lastTime)/1000,.035);lastTime=now;update(dt);draw();if(state==='playing')raf=requestAnimationFrame(loop);}
function update(dt){if(state!=='playing')return;elapsed+=dt;updateFireworks(dt);timeLeft-=dt;if(timeLeft<=0){timeLeft=0;updateHUD();gameOver();draw();return;}let dx=0,dy=0;if(keys.a||keys.arrowleft)dx--;if(keys.d||keys.arrowright)dx++;if(keys.w||keys.arrowup)dy--;if(keys.s||keys.arrowdown)dy++;const n=Math.hypot(dx,dy);if(n){dx/=n;dy/=n;player.x+=dx*player.speed*dt;player.y+=dy*player.speed*dt;player.dir=dx||player.dir;player.step+=dt*12;}player.x=Math.max(28,Math.min(W-28,player.x));player.y=Math.max(350,Math.min(500,player.y));for(const d of drops){if(!d.taken&&Math.hypot(player.x-d.x,player.y-d.y)<30){d.taken=true;oil++;score+=15;burst(d.x,d.y,'gold',14);sound(560);setText('message','OIL COLLECTED — FIND A DARK DIYA.');}}wind.x+=wind.speed*wind.dir*dt;if(wind.x>860||wind.x<100)wind.dir*=-1;if(Math.hypot(player.x-wind.x,player.y-wind.y)<40){player.x-=wind.dir*85*dt;setText('message','A STRONG BREEZE IS PUSHING YOU BACK.');}updateParticles(dt);updateHUD();}
function burst(x,y,type,count){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=35+Math.random()*150;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.5+Math.random()*.7,max:1.2,size:1.5+Math.random()*3,type});}}
function updateParticles(dt){particles=particles.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=35*dt;p.life-=dt;return p.life>0;});}
function rr(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function glow(x,y,r,color,alpha=.35){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color.replace('ALPHA',alpha));g.addColorStop(1,color.replace('ALPHA','0'));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
function draw(){drawWorld();drawFireworks();drawDrops();drawWind();drawLamps();drawPlayer();drawParticles();drawVignette();}
function drawWorld(){const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#101a34');sky.addColorStop(.55,'#26324c');sky.addColorStop(1,'#765044');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
// stars
for(let i=0;i<100;i++){const x=(i*173)%W,y=(i*79)%270;ctx.globalAlpha=.25+.45*(.5+.5*Math.sin(elapsed*1.4+i));ctx.fillStyle='#fff1cb';ctx.beginPath();ctx.arc(x,y,i%9===0?1.8:1,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
// moon
ctx.save();ctx.shadowColor='#f7dba2';ctx.shadowBlur=36;ctx.fillStyle='#f2dfb7';ctx.beginPath();ctx.arc(790,82,31,0,Math.PI*2);ctx.fill();ctx.restore();
// hills
ctx.fillStyle='#1c2c3d';ctx.beginPath();ctx.moveTo(0,280);ctx.quadraticCurveTo(160,175,330,272);ctx.quadraticCurveTo(510,170,690,270);ctx.quadraticCurveTo(830,185,960,260);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.fill();
// distant village silhouettes
for(let i=0;i<7;i++){const x=i*155-25;drawHouse(x,235+(i%2)*24,110,130,true);}
// ground
const gr=ctx.createLinearGradient(0,335,0,540);gr.addColorStop(0,'#344c42');gr.addColorStop(1,'#172b2b');ctx.fillStyle=gr;ctx.fillRect(0,335,W,205);
// path
ctx.fillStyle='#78604d';ctx.beginPath();ctx.moveTo(0,430);ctx.quadraticCurveTo(450,390,960,430);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.fill();ctx.strokeStyle='#b08b65';ctx.globalAlpha=.22;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,434);ctx.quadraticCurveTo(450,394,960,434);ctx.stroke();ctx.globalAlpha=1;
// main homes
 drawHouse(30,190,190,190,false);drawHouse(380,170,205,210,false);drawHouse(735,195,185,185,false);
// trees
 drawTree(280,330);drawTree(680,325);
// overhead festoon
ctx.strokeStyle='#c89b58';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,125);ctx.quadraticCurveTo(480,225,960,125);ctx.stroke();for(let i=0;i<28;i++){const x=i*36,y=125+Math.sin(x/960*Math.PI)*100;ctx.fillStyle=i%3===0?'#e9bd70':i%3===1?'#b65d52':'#4d9879';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5,y+13);ctx.lineTo(x+5,y+13);ctx.closePath();ctx.fill();}
// hanging lanterns
[105,480,865].forEach((x,i)=>{ctx.strokeStyle='#c99a5d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,90);ctx.stroke();glow(x,105,44,'rgba(255,174,74,ALPHA)',.25);rr(x-11,88,22,34,5,'#d89a4e','#f3d08c');rr(x-6,94,12,22,3,'#ffe0a0');});
// rangoli ground motifs
for(const x of [300,625]){ctx.save();ctx.translate(x,500);ctx.globalAlpha=.42;for(let j=0;j<8;j++){ctx.rotate(Math.PI/4);ctx.fillStyle=j%2?'#bd6f79':'#e4bd77';ctx.beginPath();ctx.ellipse(0,-13,5,14,0,0,Math.PI*2);ctx.fill();}ctx.strokeStyle='#e8c88f';ctx.beginPath();ctx.arc(0,0,19,0,Math.PI*2);ctx.stroke();ctx.restore();}}
function drawHouse(x,y,w,h,far){ctx.save();ctx.globalAlpha=far?.45:1;ctx.fillStyle='#101b25';ctx.beginPath();ctx.ellipse(x+w/2,y+h+5,w*.65,10,0,0,Math.PI*2);ctx.fill();const wall=ctx.createLinearGradient(x,y,x+w,y+h);wall.addColorStop(0,far?'#47515a':'#b77e61');wall.addColorStop(1,far?'#293744':'#704b4a');rr(x,y+48,w,h-48,4,wall,'#d4a36c');ctx.fillStyle=far?'#303c4a':'#49313a';ctx.beginPath();ctx.moveTo(x-16,y+55);ctx.lineTo(x+w/2,y-20);ctx.lineTo(x+w+16,y+55);ctx.closePath();ctx.fill();ctx.strokeStyle='#c69b62';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#241e2a';rr(x+w/2-17,y+h-65,34,65,5);for(const wx of [x+22,x+w-48]){glow(wx+13,y+95,38,'rgba(255,183,84,ALPHA)',.18);rr(wx,y+79,26,32,2,'#e5b36b','#49353c');ctx.fillStyle='#fff0bc';ctx.fillRect(wx+11,y+80,3,30);ctx.fillRect(wx,y+93,26,3);}ctx.restore();}
function drawTree(x,y){ctx.fillStyle='#3b302e';rr(x-7,y,14,62,4);for(let i=0;i<6;i++){const xx=x+Math.sin(i*2)*13,yy=y-10-i*8;ctx.fillStyle=['#244b40','#2d5b48','#38664c'][i%3];ctx.beginPath();ctx.arc(xx,yy,24-i%2*3,0,Math.PI*2);ctx.fill();}for(let i=0;i<5;i++){const xx=x-20+i*10,yy=y-32-(i%2)*13;glow(xx,yy,20,'rgba(255,190,91,ALPHA)',.12);ctx.fillStyle='#e9bd70';ctx.beginPath();ctx.arc(xx,yy,2.5,0,Math.PI*2);ctx.fill();}}
function drawDrops(){for(const d of drops){if(d.taken)continue;const bob=Math.sin(elapsed*3+d.phase)*4;glow(d.x,d.y+bob,27,'rgba(255,190,79,ALPHA)',.25);ctx.save();ctx.translate(d.x,d.y+bob);ctx.rotate(Math.PI/4);rr(-6,-6,12,12,3,'#f3c56f','#fff0bb');ctx.restore();}}
function drawWind(){const x=wind.x,y=wind.y;ctx.save();ctx.globalAlpha=.5;ctx.strokeStyle='#b9d2d6';ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(x,y+i*9,24+i*8,5,0,Math.PI*.1,Math.PI*1.1);ctx.stroke();}ctx.restore();}
function drawLamps(){for(const l of lamps){if(l.lit)glow(l.x,l.y-8,65,'rgba(255,177,70,ALPHA)',.28);ctx.save();ctx.translate(l.x,l.y);ctx.fillStyle='#9b5538';ctx.beginPath();ctx.ellipse(0,0,17,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d18c4f';ctx.beginPath();ctx.ellipse(0,-3,15,7,0,Math.PI,Math.PI*2);ctx.fill();ctx.strokeStyle='#efc17b';ctx.lineWidth=1.5;ctx.stroke();if(l.lit){const f=Math.sin(elapsed*12+l.x)*2;ctx.shadowColor='#ffb342';ctx.shadowBlur=22;ctx.fillStyle='#fff0a6';ctx.beginPath();ctx.moveTo(0,-7);ctx.quadraticCurveTo(-9,-19+f,0,-29-f);ctx.quadraticCurveTo(9,-18,0,-7);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#ff9b36';ctx.beginPath();ctx.ellipse(0,-9,3,6,0,0,Math.PI*2);ctx.fill();}else{ctx.fillStyle='#453a3a';ctx.beginPath();ctx.arc(0,-8,2,0,Math.PI*2);ctx.fill();}ctx.restore();}}
function drawPlayer(){
 const x=player.x,y=player.y;
 const moving=!!(keys.a||keys.d||keys.w||keys.s||keys.arrowleft||keys.arrowright||keys.arrowup||keys.arrowdown);
 const phase=moving?player.step:Math.sin(elapsed*1.7)*.08;
 const stride=moving?Math.sin(phase)*.72:Math.sin(elapsed*1.8)*.035;
 const armSwing=moving?Math.sin(phase+Math.PI)*.62:Math.sin(elapsed*1.8)*.035;
 ctx.save();ctx.translate(x,y+Math.abs(Math.sin(phase))* (moving?2.2:.35));ctx.scale(player.dir<0?-1:1,1);
 // grounded shadow
 ctx.fillStyle='rgba(4,8,13,.48)';ctx.beginPath();ctx.ellipse(0,2,20,6,0,0,Math.PI*2);ctx.fill();
 // legs: articulated upper/lower sections
 function leg(side,angle){ctx.save();ctx.translate(side*5,-12);ctx.rotate(angle);ctx.strokeStyle='#263b4a';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,11);ctx.stroke();ctx.translate(0,11);ctx.rotate(-angle*.35);ctx.strokeStyle='#d2a06d';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,8);ctx.stroke();ctx.strokeStyle='#171c25';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(6,9);ctx.stroke();ctx.restore();}
 leg(-1,-stride);leg(1,stride);
 // kurta silhouette and fabric folds
 ctx.fillStyle='#b56f45';ctx.beginPath();ctx.moveTo(-10,-33);ctx.quadraticCurveTo(0,-37,10,-33);ctx.lineTo(14,-9);ctx.quadraticCurveTo(0,-4,-14,-9);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(255,218,163,.55)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,-32);ctx.lineTo(0,-10);ctx.moveTo(-7,-28);ctx.lineTo(-5,-12);ctx.stroke();
 // moving arms with elbow and forearm joints
 function arm(side,angle){ctx.save();ctx.translate(side*10,-29);ctx.rotate(angle*side);ctx.strokeStyle='#b56f45';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(side*3,10);ctx.stroke();ctx.translate(side*3,10);ctx.rotate(-angle*.45);ctx.strokeStyle='#d6a276';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(side*2,8);ctx.stroke();ctx.fillStyle='#d6a276';ctx.beginPath();ctx.arc(side*2,9,3,0,Math.PI*2);ctx.fill();ctx.restore();}
 arm(-1,armSwing);arm(1,-armSwing);
 // neck and head
 ctx.fillStyle='#b77f58';ctx.fillRect(-3,-39,6,8);ctx.fillStyle='#c98e64';ctx.beginPath();ctx.ellipse(0,-47,8.2,10,0,0,Math.PI*2);ctx.fill();
 // hair, ear, eye, nose and subtle smile
 ctx.fillStyle='#211d20';ctx.beginPath();ctx.arc(0,-50,8.5,Math.PI,Math.PI*2);ctx.quadraticCurveTo(8,-52,7,-45);ctx.quadraticCurveTo(2,-43,-7,-45);ctx.closePath();ctx.fill();
 ctx.fillStyle='#f4e4cb';ctx.beginPath();ctx.arc(3,-47,1.05,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#754a3b';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(3,-43);ctx.lineTo(5,-42);ctx.stroke();
 ctx.fillStyle='#d6a276';ctx.beginPath();ctx.arc(-8,-46,2,0,Math.PI*2);ctx.fill();
 // scarf detail
 ctx.strokeStyle='#e5c17d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-4,-34);ctx.lineTo(3,-28);ctx.lineTo(5,-18);ctx.stroke();
 ctx.restore();
}
// Festival fireworks: rockets rise into the night sky and burst into colourful sparks.
function updateFireworks(dt){
 fireworkClock-=dt;
 if(fireworkClock<=0){
  fireworkClock=1.35+Math.random()*1.65;
  const colors=['#ffd36e','#ff806e','#8fe3d0','#c5a0ff','#fff0c2'];
  fireworks.push({kind:'rocket',x:95+Math.random()*(W-190),y:H+8,vx:(Math.random()-.5)*24,vy:-245-Math.random()*75,age:0,fuse:.95+Math.random()*.35,color:colors[Math.floor(Math.random()*colors.length)],trail:[]});
 }
 const next=[];
 for(const f of fireworks){
  if(f.kind==='rocket'){
   f.age+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=48*dt;
   f.trail.push({x:f.x,y:f.y,life:.28});f.trail=f.trail.map(t=>({...t,life:t.life-dt})).filter(t=>t.life>0);
   if(f.age>=f.fuse){
    const count=42+Math.floor(Math.random()*22);
    for(let i=0;i<count;i++){const a=Math.PI*2*i/count+(Math.random()-.5)*.12,sp=55+Math.random()*175;next.push({kind:'spark',x:f.x,y:f.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.8+Math.random()*.85,max:1.65,size:1.5+Math.random()*2.2,color:f.color});}
    for(let i=0;i<12;i++){const a=Math.random()*Math.PI*2,sp=20+Math.random()*75;next.push({kind:'spark',x:f.x,y:f.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.45+Math.random()*.35,max:.8,size:1+Math.random()*1.5,color:'#fff2c4'});}
   }else next.push(f);
  }else{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=105*dt;f.vx*=.992;f.life-=dt;if(f.life>0)next.push(f);}
 }
 fireworks=next;
}
function drawFireworks(){
 for(const f of fireworks){
  if(f.kind==='rocket'){
   for(const t of f.trail){ctx.globalAlpha=Math.max(0,t.life/.28)*.55;ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(t.x,t.y,2.2,0,Math.PI*2);ctx.fill();}
   ctx.globalAlpha=1;glow(f.x,f.y,17,'rgba(255,220,150,ALPHA)',.25);ctx.fillStyle='#fff4cf';ctx.beginPath();ctx.arc(f.x,f.y,2.8,0,Math.PI*2);ctx.fill();
  }else{const a=Math.max(0,f.life/f.max);ctx.globalAlpha=a;ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(f.x,f.y,f.size,0,Math.PI*2);ctx.fill();}
 }
 ctx.globalAlpha=1;
}

function drawParticles(){for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.type==='gold'?'#ffd88c':'#f4c56e';ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
function drawVignette(){const g=ctx.createRadialGradient(W/2,H/2,150,W/2,H/2,620);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(3,7,15,.42)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
loadLevel();draw();
