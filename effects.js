(() => {
'use strict';
// Presentation only: rules and results come from server/game logic.
const names={single:'Đánh lẻ',pair:'Đôi',triple:'Sám cô',straight:'Sảnh',quad:'Tứ quý',pairs3:'Ba đôi thông',pairs4:'Bốn đôi thông'};
const specials={
  cut_quad:['⚡ CHẶT TỨ QUÝ!','legendary'],
  cut_pig:['⚡ CHẶT HEO!','legendary'],
  cut_combo:['⚡ CHẶT ĐÔI THÔNG!','legendary'],
  four_kind:['👑 TỨ QUÝ!','epic'],
  four_pairs:['⚡ BỐN ĐÔI THÔNG!','epic'],
  three_pairs:['✨ BA ĐÔI THÔNG!','rare'],
  long_straight:['🌈 SẢNH DÀI!','rare'],
  heart_pig:['♥ HEO CƠ!','rare'],
  victory:['🏆 CHIẾN THẮNG!','legendary']
};
const banner=document.getElementById('specialBanner');
let timer=null;
function classify(combo,previous){
  if(!combo)return null;
  const pig=previous?.rank===12;
  const chopping=pig||previous?.type==='quad'||previous?.type==='pairs3';
  if(combo.type==='pairs4'&&chopping)return previous?.type==='quad'?'cut_quad':'cut_pig';
  if(combo.type==='quad'&&chopping)return previous?.type==='quad'?'cut_quad':pig?'cut_pig':'cut_combo';
  if(combo.type==='pairs3'&&pig)return 'cut_pig';
  if(combo.type==='quad')return 'four_kind';
  if(combo.type==='pairs4')return 'four_pairs';
  if(combo.type==='pairs3')return 'three_pairs';
  if(combo.type==='straight'&&combo.n>=7)return 'long_straight';
  if(combo.cards?.includes(51))return 'heart_pig';
  return null;
}
function label(event){
  if(!event)return '';
  const cards=event.cards||[];
  if(event.effectType&&specials[event.effectType])return specials[event.effectType][0];
  return (names[event.comboType]||'Bộ bài')+(event.comboType==='straight'?' '+cards.length+' lá':'');
}
function play(event){
  if(!event)return;
  const type=event.effectType;
  if(!type||!specials[type]||!banner)return;
  const [title,tier]=specials[type];
  clearTimeout(timer);
  banner.hidden=false;banner.textContent=title;banner.className='special-banner '+tier;
  // Restart CSS animation without persistent particle meshes.
  banner.style.animation='none';void banner.offsetHeight;banner.style.animation='';
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  window.PawAudio?.sfx(type.startsWith('cut')?'cut':type==='victory'?'win':'special');
  window.PawScene?.special?.(type,reduced?0:.85);
  timer=setTimeout(()=>{banner.hidden=true;banner.textContent='';},reduced?900:1800);
}
function reset(){clearTimeout(timer);if(banner){banner.hidden=true;banner.textContent=''}}
window.PawEffects={classify,label,play,reset};
})();