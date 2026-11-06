(() => {
'use strict';
const $=id=>document.getElementById(id),dialog=$('godCardDialog'),root=$('godContent');
if(!dialog||!root)return;
const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const label=id=>['3','4','5','6','7','8','9','10','J','Q','K','A','2'][Math.floor(id/4)]+['♠','♣','♦','♥'][id%4];
const specs={
 hide_card:{name:'Giấu bài',rank:'D',icon:'🫳',cap:2,cooldown:3,needsCard:true},
 secret_swap:{name:'Đổi lén',rank:'C',icon:'🔄',cap:1,cooldown:5,needsCard:true,target:true},
 peek_cards:{name:'Nhìn trộm',rank:'B',icon:'👁',cap:2,cooldown:4,target:true},
 boxing:{name:'Đấm bốc',rank:'A',icon:'🥊',cap:2,cooldown:3,target:true},
 water_gun:{name:'Súng nước',rank:'A',icon:'💦',cap:2,cooldown:3,target:true},
 do_thanh:{name:'Đỗ Thánh',rank:'S',icon:'✨',cap:1,cooldown:0,needsCard:true,needsDestination:true}
};
let context=null,current='hide_card',fromCard=null,toCard=null,targetSeat=null,sending=false;
function msg(s){$('godMessage').textContent=s||''}
function available(skill){
 const s=context?.room?.game?.skillState;
 if(!s)return false;
 const def=specs[skill];if(!def)return false;
 const used=s.used?.[skill]||0,last=s.lastUse?.[skill]??-Infinity;
 return used<def.cap&&s.personalTurns-last>=def.cooldown;
}
function selector(labelText,items,selected,change){
 const wrapper=make('label',labelText,'v9-control-label'),select=make('select');
 for(const [v,name] of items){const opt=make('option',name);opt.value=v;select.append(opt)}
 select.value=String(selected);
 select.addEventListener('change',()=>change(Number(select.value)));
 wrapper.append(select);return wrapper;
}
function redraw(){
 root.replaceChildren();
 if(!context?.room?.game)return;
 const g=context.room.game,me=context.room.seat;
 const owned=Array.isArray(g.equippedSkills)?g.equippedSkills:['hide_card'];
 if(!owned.includes(current))current=owned[0]||'hide_card';
 const grid=make('div',undefined,'v9-god-grid');
 for(const id of owned){
  const def=specs[id];if(!def)continue;
  const used=g.skillState?.used?.[id]||0;
  const tile=make('button',undefined,'v9-god-tile rank-'+def.rank+(current===id?' active':''));
  tile.type='button';tile.disabled=!available(id);tile.append(make('span',def.icon,'v9-god-icon'));
  tile.append(make('strong',def.name),make('small','Hạng '+def.rank+' · '+used+'/'+def.cap+' lần'));
  if(!available(id))tile.append(make('small',used>=def.cap?'Đã hết lượt':'Đang hồi chiêu'));
  tile.addEventListener('click',()=>{current=id;redraw()});grid.append(tile);
 }
 root.append(grid);
 const def=specs[current];if(!def||!available(current)){msg('Chọn một thẻ đang khả dụng.');return}
 const controls=make('div',undefined,'v9-god-controls');
 if(def.needsCard){
  const ids=g.hand||[];if(!ids.length){msg('Không còn lá bài để sử dụng.');return}
  if(!ids.includes(fromCard))fromCard=context.chosen.find(c=>ids.includes(c))??ids[0];
  controls.append(selector('Lá muốn sử dụng',ids.map(c=>[c,label(c)]),fromCard,v=>{fromCard=v;redraw()}));
 }
 if(def.target){
  const players=context.room.players.map((p,i)=>[i,p?.name||'Ghế '+(i+1)]).filter(([i,p])=>i!==me&&context.room.players[i]);
  if(!players.length){msg('Không có đối thủ phù hợp.');return}
  if(!players.some(([i])=>i===targetSeat))targetSeat=players[0][0];
  controls.append(selector('Đối thủ',players,targetSeat,v=>{targetSeat=v;redraw()}));
 }
 if(def.needsDestination){
  const heading=make('h3','Chọn lá Đỗ Thánh trong 52 lá');controls.append(heading);
  const hint=make('p','Các lá đã xuất hiện trên bàn hoặc ở tay bạn không thể chọn. Lá ở tay đối thủ sẽ được tráo, giữ đủ 52 lá.','v9-tip');controls.append(hint);
  const usedCards=new Set((g.events||[]).filter(e=>e.kind==='play').flatMap(e=>e.cards||[]));
  const picker=make('div',undefined,'v9-card-picker');
  for(let id=0;id<52;id++){
   const b=make('button',label(id),'v9-pick-card'+(id%4>1?' red':'')+(toCard===id?' chosen':''));
   b.type='button';b.disabled=g.hand.includes(id)||usedCards.has(id);
   b.addEventListener('click',()=>{toCard=id;redraw()});picker.append(b);
  }
  controls.append(picker);
 }
 const confirm=make('button','✨ Dùng '+def.name,'primary v9-use-skill');
 confirm.type='button';confirm.disabled=sending||g.turn!==me||(def.needsDestination&&toCard===null);
 confirm.addEventListener('click',async()=>{
  if(sending)return;sending=true;confirm.disabled=true;msg('Đang xác nhận Thần Bài trên máy chủ…');
  const payload={skillId:current,actionId:'god-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),expectedRevision:context.room.revision};
  if(def.needsCard)payload.fromCard=fromCard;
  if(def.target)payload.targetSeat=targetSeat;
  if(def.needsDestination)payload.toCard=toCard;
  try{
   const ok=await context.onUse(payload);
   if(ok){close()}else msg('Thao tác chưa thành công. Xem thông báo ở bàn chơi.');
  }catch(e){msg(e.message)}finally{sending=false;confirm.disabled=false}
 });
 controls.append(confirm);root.append(controls);msg('');
}
function open(input){
 context=input;current=input.room.game?.equippedSkills?.[0]||'hide_card';
 fromCard=input.chosen?.[0]??null;toCard=null;targetSeat=input.target;
 dialog.showModal();redraw();
}
function close(){if(dialog.open)dialog.close();context=null;msg('')}
$('godClose')?.addEventListener('click',close);
window.PawGodCards={open,close};
})();