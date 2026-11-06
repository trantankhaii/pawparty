(() => {
'use strict';
// All sounds are synthesized locally from original note patterns; no downloaded audio or APIs.
const button=document.getElementById('musicToggle');
const AC=window.AudioContext||window.webkitAudioContext;
let ctx=null,music=false,beat=0,timer=null,lastFx=0;
function audio(){if(!AC)return null;try{if(!ctx)ctx=new AC();if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx}catch{return null}}
function tone(freq,duration=.12,volume=.045,type='sine',delay=0){
  const c=audio();if(!c)return;const when=c.currentTime+delay;
  const osc=c.createOscillator(),gain=c.createGain();
  osc.type=type;osc.frequency.setValueAtTime(Math.max(55,freq),when);
  gain.gain.setValueAtTime(.0001,when);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),when+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
  osc.connect(gain);gain.connect(c.destination);
  osc.start(when);osc.stop(when+duration+.02);
}
function sfx(kind='tap'){
  const now=Date.now();if(now-lastFx<35)return;lastFx=now;
  if(kind==='select'){tone(520,.08,.028,'triangle');tone(780,.09,.015,'sine',.035)}
  else if(kind==='play'){tone(290,.12,.06,'triangle');tone(450,.10,.036,'sine',.07);tone(610,.13,.018,'sine',.13)}
  else if(kind==='pass'){tone(230,.15,.025,'sine');tone(180,.17,.02,'sine',.075)}
  else if(kind==='win'){[440,550,660,880].forEach((n,i)=>tone(n,.23,.04,'triangle',i*.13))}
  else if(kind==='interact'){tone(660,.12,.03,'square');tone(990,.18,.026,'sine',.1)}
  else if(kind==='shuffle'){for(let i=0;i<5;i++)tone(180+i*65,.065,.022,'triangle',i*.045)}
  else tone(440,.07,.02,'sine');
}
// Gentle procedural background, original 16-beat melody.
const melody=[220,0,261.63,329.63,0,392,329.63,0,246.94,0,293.66,369.99,0,329.63,293.66,0];
const bass=[110,110,130.81,130.81,123.47,123.47,146.83,146.83];
function tick(){
  if(!music||document.hidden)return;
  const index=beat++%16,top=melody[index];
  if(top)tone(top,.26,.013,'triangle');
  if(index%2===0)tone(bass[Math.floor(index/2)],.42,.018,'sine');
  if(index%4===2)tone(880,.035,.004,'sine');
}
function updateButton(){if(!button)return;button.textContent=music?'🎵 Nhạc: Bật':'🎵 Nhạc: Tắt';button.setAttribute('aria-pressed',String(music));button.title='Âm thanh hiệu ứng được bật khi thao tác; nhấn để '+(music?'tắt':'bật')+' nhạc nền';}
function setMusic(on){
  music=!!on&&!!AC;clearInterval(timer);timer=null;
  if(music){audio();beat=0;tick();timer=setInterval(tick,360)}
  updateButton();return music;
}
button?.addEventListener('click',()=>{sfx('tap');setMusic(!music)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx?.suspend().catch(()=>{});else if(music)ctx?.resume().catch(()=>{})});
window.PawAudio={sfx,setMusic,musicEnabled:()=>music};
updateButton();
})();