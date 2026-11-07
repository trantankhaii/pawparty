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
function closeMenu(){}
let quality='auto';try{const v=localStorage.getItem('paw-v8-graphics');if(['auto','low','high','max'].includes(v))quality=v}catch{}
const gfx=document.getElementById('graphicsQuality');if(gfx){gfx.value=quality;gfx.addEventListener('change',()=>{quality=gfx.value;try{localStorage.setItem('paw-v8-graphics',quality)}catch{};window.location?.reload?.()})}
const game=document.getElementById('game');
const fullButton=document.getElementById('fullscreenToggle');
const fullPrompt=document.getElementById('fullscreenPrompt');
const fullNotice=document.getElementById('fullscreenNotice');
if(game&&fullButton&&fullPrompt&&fullNotice&&window.matchMedia){
  const page=document.documentElement;
  const landscape=window.matchMedia('(orientation: landscape) and (pointer: coarse)');
  const request=page.requestFullscreen||page.webkitRequestFullscreen||page.webkitRequestFullScreen;
  const exit=document.exitFullscreen||document.webkitExitFullscreen||document.webkitCancelFullScreen;
  const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  let declined=false, pending=false, automatic=false;
  function sync(){
    const enabled=active();
    fullButton.setAttribute('aria-pressed',String(enabled));
    fullButton.textContent=enabled?'Thoát toàn màn hình':'Toàn màn hình';
    fullPrompt.hidden=!request||enabled||game.hidden||!landscape.matches||declined;
  }
  async function enter(auto=false){
    if(active()||pending||!request)return;
    pending=true;
    try{
      await request.call(page);
      automatic=auto;
      fullNotice.hidden=true;
    }catch{
      if(!auto){
        fullNotice.textContent='Trình duyệt chưa cho bật toàn màn hình. Hãy thử mở game bằng trình duyệt ngoài.';
        fullNotice.hidden=false;
      }
    }finally{pending=false;sync()}
  }
  function onLayout(){
    if(game.hidden||!landscape.matches){
      if(automatic&&active()&&exit)Promise.resolve(exit.call(document)).catch(()=>{});
      declined=false;
    }else if(!declined){
      void enter(true);
    }
    sync();
  }
  fullButton.onclick=async()=>{
    if(active()){
      declined=true;automatic=false;
      if(exit)await Promise.resolve(exit.call(document)).catch(()=>{});
    }else if(request){await enter(false)}
    else{
      fullNotice.textContent='Trình duyệt này không hỗ trợ toàn màn hình. Trên iPhone, hãy mở bằng Safari và chọn Thêm vào MH chính.';
      fullNotice.hidden=false;
    }
    sync();
  };
  fullPrompt.onclick=()=>enter(false);
  if(landscape.addEventListener)landscape.addEventListener('change',onLayout);else landscape.addListener(onLayout);
  document.addEventListener('fullscreenchange',sync);
  document.addEventListener('webkitfullscreenchange',sync);
  new MutationObserver(onLayout).observe(game,{attributes:true,attributeFilter:['hidden']});
  sync();
}
window.PawUI={card,closeMenu,quality,label:id=>ranks[Math.floor(id/4)]+' '+suits[id%4]};
})();