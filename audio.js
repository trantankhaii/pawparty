(() => {
'use strict';
// Original upbeat 16-step lounge loop; synthesized locally without licensed audio.
const button=document.getElementById('musicToggle');
const panel=document.getElementById('audioPanel');
const settings=document.getElementById('soundSettings');
const bgmSlider=document.getElementById('bgmVolume');
const sfxSlider=document.getElementById('sfxVolume');
const AC=window.AudioContext||window.webkitAudioContext;
let ctx=null,timer=null,step=0,playing=false,musicVolume=.22,effectVolume=.35,wantedMusic=true,lastFx=0;
try{
 const saved=localStorage.getItem('paw-v8-audio');
 if(saved){const s=JSON.parse(saved);wantedMusic=s.music!==false;musicVolume=Math.max(0,Math.min(1,Number(s.bgm??.22)));effectVolume=Math.max(0,Math.min(1,Number(s.sfx??.35)));}
}catch{}
function save(){try{localStorage.setItem('paw-v8-audio',JSON.stringify({music:wantedMusic,bgm:musicVolume,sfx:effectVolume}))}catch{}}
function audio(){if(!AC)return null;try{if(!ctx)ctx=new AC();if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx}catch{return null}}
function note(freq,duration=.1,gain=.1,type='triangle',delay=0,vol=effectVolume){
 const c=audio();if(!c||!vol)return;
 const osc=c.createOscillator(),v=c.createGain(),t=c.currentTime+delay;
 osc.type=type;osc.frequency.setValueAtTime(Math.max(55,freq),t);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(Math.max(.0002,gain*vol),t+.009);
 v.gain.exponentialRampToValueAtTime(.0001,t+duration);
 osc.connect(v);v.connect(c.destination);osc.start(t);osc.stop(t+duration+.022);
}
let noiseBuffer;
function noise(duration,volume,frequency,delay=0){
 const c=audio();
 if(!c||!effectVolume||!c.createBuffer)return;
 if(!noiseBuffer){
  noiseBuffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
  const channel=noiseBuffer.getChannelData(0);
  for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1;
 }
 const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
 const at=c.currentTime+delay;
 source.buffer=noiseBuffer;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.68;
 gain.gain.setValueAtTime(.0001,at);
 gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*effectVolume),at+Math.min(.12,duration*.25));
 gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
 source.connect(filter);filter.connect(gain);gain.connect(c.destination);
 source.start(at,Math.random()*.25);source.stop(at+duration);
}
function sfx(type='tap'){
 if(Date.now()-lastFx<26)return;lastFx=Date.now();
 const chord=(arr,d=.1,typeName='triangle')=>arr.forEach((n,i)=>note(n,d,.13,typeName,i*.055));
 if(type==='select')chord([490,670],.075);
 else if(type==='play')chord([260,370,520],.12);
 else if(type==='pass')chord([230,180],.16,'sine');
 else if(type==='cut')chord([180,270,540,810],.20,'sawtooth');
 else if(type==='special')chord([390,520,660,880],.17);
 else if(type==='race-start'){noise(.34,.65,1250);note(92,.18,.17,'sawtooth');noise(.29,.12,650,.15);}
 else if(type==='hoof'){note(105,.060,.085,'triangle');noise(.055,.14,440);note(82,.07,.07,'triangle',.094);noise(.057,.09,590,.094);}
 else if(type==='race-wind')noise(1.86,.056,450);
 else if(type==='race-finish'){noise(1.55,.18,1600);noise(.83,.12,920,.21);chord([440,554,659,880],.26);}
 else if(type==='dice-win'){note(120,.11,.16,'sawtooth');chord([523,659,784,1047],.25);}
 else if(type==='dice-loss')chord([330,262,196],.25,'sine');
 else if(type==='win')chord([440,550,660,880,990],.26);
 else if(type==='shuffle')chord([180,230,280,330],.05);
 else if(type==='interact')chord([680,900],.13);
 else note(430,.06,.05);
}
const melody=[0,523.25,0,659.25,783.99,0,659.25,0,587.33,0,698.46,0,783.99,698.46,587.33,0,0,659.25,0,783.99,880,0,783.99,0,698.46,0,659.25,587.33,523.25,0,493.88,0];
const bass=[130.81,130.81,146.83,146.83,123.47,123.47,164.81,164.81];
function beat(){
 if(!playing||document.hidden||!musicVolume)return;
 const n=step++%32,m=melody[n];
 if(m)note(m,.14,.12,'triangle',0,musicVolume);
 if(n%4===0)note(bass[Math.floor(n/4)%8],.29,.18,'sine',0,musicVolume);
 if(n%8===4)note(880,.025,.05,'square',0,musicVolume);
 if(n%4===2)note(1200,.018,.022,'triangle',0,musicVolume);
}
function update(){
 if(button){button.textContent=playing?'🎵 Nhạc: Bật':'🎵 Nhạc: Tắt';button.setAttribute('aria-pressed',String(playing))}
 if(bgmSlider)bgmSlider.value=String(Math.round(musicVolume*100));
 if(sfxSlider)sfxSlider.value=String(Math.round(effectVolume*100));
}
function setMusic(on){
 wantedMusic=!!on;clearInterval(timer);timer=null;playing=false;
 if(wantedMusic&&AC){audio();playing=true;step=0;beat();timer=setInterval(beat,173)}
 update();save();return playing;
}
function startForGame(){if(!playing&&wantedMusic)setMusic(true)}
button?.addEventListener('click',()=>setMusic(!playing));
settings?.addEventListener('click',()=>{if(panel)panel.hidden=!panel.hidden});
bgmSlider?.addEventListener('input',e=>{musicVolume=Number(e.target.value)/100;update();save()});
sfxSlider?.addEventListener('input',e=>{effectVolume=Number(e.target.value)/100;update();save()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx?.suspend().catch(()=>{});else if(playing)ctx?.resume().catch(()=>{})});
window.PawAudio={sfx,setMusic,startForGame,musicEnabled:()=>playing,volumes:()=>({music:musicVolume,effects:effectVolume})};
update();
})();