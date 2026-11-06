(() => {
'use strict';
const ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
const suits=['♠','♣','♦','♥'];
function card(id,selected=false){
  const rank=ranks[Math.floor(id/4)],suit=suits[id%4];
  const b=document.createElement('button');
  b.type='button';b.className='card playing-card'+(id%4>1?' red':'')+(selected?' selected':'');
  b.setAttribute('aria-label',rank+' '+suit+(selected?' đã chọn':''));
  b.dataset.card=String(id);
  const top=document.createElement('span');top.className='card-corner';top.textContent=rank+' '+suit;
  const mark=document.createElement('span');mark.className='card-pip';mark.textContent=suit;
  const bottom=document.createElement('span');bottom.className='card-corner card-corner-bottom';bottom.textContent=rank+' '+suit;
  b.append(top,mark,bottom);return b;
}
const menu=document.getElementById('interactionMenu');
const toggle=document.getElementById('actionToggle');
function closeMenu(){if(!menu||!toggle)return;menu.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.classList.remove('expanded')}
if(menu&&toggle){
  toggle.addEventListener('click',()=>{const opening=menu.hidden;menu.hidden=!opening;toggle.setAttribute('aria-expanded',String(opening));toggle.classList.toggle('expanded',opening);window.PawAudio?.sfx('tap')});
  menu.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',closeMenu));
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))closeMenu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
}
let quality='auto';try{const v=localStorage.getItem('paw-v8-graphics');if(['auto','low','high'].includes(v))quality=v}catch{}
const gfx=document.getElementById('graphicsQuality');if(gfx){gfx.value=quality;gfx.addEventListener('change',()=>{quality=gfx.value;try{localStorage.setItem('paw-v8-graphics',quality)}catch{};window.location?.reload?.()})}
window.PawUI={card,closeMenu,quality,label:id=>ranks[Math.floor(id/4)]+' '+suits[id%4]};
})();