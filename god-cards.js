(function godHudModule(){
'use strict';
const $=id=>document.getElementById(id);
const hud=$('godHud'),deck=$('godHudCards'),hint=$('godTargetHint'),picker=$('godDestPicker'),feedback=$('godFeedback'),toggle=$('godHudToggle');
const defs={
 hide_card:{name:'Giấu bài',rank:'D',uses:2,cool:3,one:true},
 secret_swap:{name:'Đổi lén',rank:'C',uses:1,cool:5,one:true,target:true},
 peek_cards:{name:'Nhìn trộm',rank:'B',uses:2,cool:4,target:true},
 boxing:{name:'Đấm bốc',rank:'A',uses:2,cool:3,target:true},
 water_gun:{name:'Súng nước',rank:'A',uses:2,cool:3,target:true},
 do_thanh:{name:'Đỗ Thánh',rank:'S',uses:1,cool:0,one:true,pick:true}
};
const ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2'],suits=['♠','♣','♦','♥'];
let context=null,pending=null,sending=false,lastRoom='',info='',railCollapsed=false;
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
const label=id=>ranks[Math.floor(id/4)]+suits[id%4];
function setRail(collapsed){
 railCollapsed=!!collapsed;
 hud?.classList.toggle('is-collapsed',railCollapsed);
 if(toggle){
  toggle.textContent=railCollapsed?'▾':'▴';
  toggle.setAttribute('aria-expanded',String(!railCollapsed));
  toggle.setAttribute('aria-label',railCollapsed?'Mở bộ Thần Bài':'Thu gọn bộ Thần Bài');
  toggle.title=railCollapsed?'Hiện các thẻ Thần Bài':'Thu gọn để nhìn rõ bàn chơi';
 }
}
toggle?.addEventListener('click',()=>setRail(!railCollapsed));
function notice(msg){info=msg;if(feedback)feedback.textContent=msg;}
function cancel(){pending=null;render();}
function close(){context=null;pending=null;sending=false;lastRoom='';if(hud)hud.hidden=true;if(hint)hint.hidden=true;if(picker)picker.hidden=true;document.getElementById('players')?.classList.remove('picking-target');}
function available(id){
 const def=defs[id],g=context?.room?.game;if(!def||!g)return false;
 const used=g.skillState?.used?.[id]||0,last=g.skillState?.lastUse?.[id]??-Infinity,steps=g.skillState?.personalTurns??0;
 return used<def.uses&&steps-last>=def.cool;
}
function valid(){
 const room=context?.room,g=room?.game;
 return room?.mode==='skill'&&room?.status==='playing'&&g&&g.turn===room.seat&&!g.first;
}
async function activate(skillId,target=null,toCard=null){
 if(sending||!context||!valid())return;
 const def=defs[skillId],selected=context.chosen||[];
 if(!def||!available(skillId))return notice('Thẻ chưa sẵn sàng. Kiểm tra lượt dùng và hồi chiêu.');
 if(def.one&&selected.length!==1){pending=null;notice('Hãy chạm chọn đúng 1 lá trên tay trước khi dùng '+def.name+'.');render();return}
 if(def.target&&(target===null||target===context.room.seat)){
   pending={skillId,from: selected[0]??null,step:'target'};
   notice('Chạm trực tiếp vào tên hoặc nhân vật đối thủ để dùng '+def.name+'.');
   render();return;
 }
 if(def.pick&&!Number.isInteger(toCard)){
   pending={skillId,from:selected[0],step:'card'};
   notice('Chọn lá muốn biến thành ngay trên bảng bài dưới đây.');
   render();return;
 }
 const payload={skillId,actionId:'god-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,13),expectedRevision:context.room.revision};
 if(def.one)payload.fromCard=selected[0];
 if(def.target)payload.targetSeat=target;
 if(def.pick)payload.toCard=toCard;
 sending=true;notice('Đang tung '+def.name+'…');render();
 try{
   const ok=await context.onUse(payload);
   if(ok){pending=null;notice('✦ '+def.name+' đã kích hoạt!');}
   else notice('Chưa kích hoạt được, hãy xem thông báo trên bàn.');
 }catch(e){notice(e?.message||'Không thể sử dụng Thần Bài');}
 finally{sending=false;render();}
}
function tap(skillId){
 if(!valid()){notice('Chưa đến lượt hoặc chưa đánh lá 3♠ mở đầu.');return}
 if(!available(skillId)){notice('Thẻ đang hồi chiêu hoặc đã hết số lần dùng.');return}
 pending=null;activate(skillId);
}
function targetTap(seat){
 if(!pending||pending.step!=='target'||sending)return false;
 if(seat===context?.room?.seat)return false;
 const room=context?.room;
 if(!room?.players?.[seat]||room?.game?.counts?.[seat]===0){notice('Chọn người chơi còn bài.');return true}
 const id=pending.skillId;
 const from=pending.from;
 if(defs[id].one&&(context.chosen?.length!==1||context.chosen[0]!==from)){pending=null;notice('Tay bài đã thay đổi. Hãy chọn lại lá rồi dùng kỹ năng.');render();return true}
 pending=null;activate(id,seat);
 return true;
}
function destination(id){if(!pending||pending.step!=='card')return;if(context.chosen?.length!==1||context.chosen[0]!==pending.from){pending=null;notice('Hãy chọn lại một lá trên tay.');render();return}const skill=pending.skillId;pending=null;activate(skill,null,id);}
function render(){
 if(!hud||!deck||!context)return;
 hud.classList.toggle('is-collapsed',railCollapsed);
 const room=context.room,g=room?.game;
 if(room.mode!=='skill'){close();return}
 hud.hidden=false;
 deck.replaceChildren();
 const equipped=g?.equippedSkills||['hide_card'];
 const canUse=valid();
 for(const id of equipped){
   const d=defs[id];if(!d)continue;
   const btn=el('button',undefined,'god-inline-card rank-'+d.rank+(pending?.skillId===id?' awaiting':''));
   btn.type='button';btn.dataset.skill=id;
   const used=g?.skillState?.used?.[id]||0,remaining=d.uses-used;
   const ready=available(id);
   const awaitingCard=d.one&&context.chosen?.length!==1;
   btn.classList.toggle('cooldown',!ready||!canUse);
   btn.classList.toggle('requires-card',ready&&canUse&&awaitingCard);
   btn.disabled=sending||!canUse||!ready;
   btn.title=d.name+(awaitingCard?' · Chọn 1 lá trên tay trước':'');
   const im=el('img');im.alt='';im.loading='eager';im.src=window.PawArtwork?.skill(id)||'';
   const meta=el('div',undefined,'god-inline-meta');
   meta.append(el('strong',d.name),el('small','HẠNG '+d.rank+' · '+remaining+'/'+d.uses));
   btn.append(im,meta);
   if(ready&&canUse&&awaitingCard)btn.setAttribute('aria-label',d.name+' · Cần chọn một lá bài');
   btn.addEventListener('click',()=>tap(id));deck.append(btn);
 }
 if($('godHudStatus'))$('godHudStatus').textContent=!canUse?'Chờ tới lượt của bạn':pending?.step==='target'?'Chạm chọn đối thủ':pending?.step==='card'?'Chọn lá biến thành':context.chosen?.length===1?'Đã chọn 1 lá':'Chọn lá trên tay để kích hoạt';
 const targetActive=pending?.step==='target';
 if(hint){
   hint.hidden=!targetActive;
   if(targetActive){hint.replaceChildren();hint.append(el('span','🎯 Chạm vào tên đối thủ đang ngồi quanh bàn',''));
     const cancelBtn=el('button','Hủy','');cancelBtn.type='button';cancelBtn.addEventListener('click',cancel);hint.append(cancelBtn)}
 }
 const players=$('players');players?.classList.toggle('picking-target',targetActive);
 if(players){for(const p of players.querySelectorAll('.player'))p.classList.toggle('skill-target-ready',targetActive);}
 if(picker){
   picker.hidden=pending?.step!=='card';
   if(!picker.hidden){
     picker.replaceChildren();
     const title=el('div','✨ ĐỖ THÁNH · Chọn lá muốn biến thành','god-dest-title'),cancelBtn=el('button','✕ Hủy','');
     cancelBtn.addEventListener('click',cancel);title.append(cancelBtn);picker.append(title);
     const grid=el('div',undefined,'god-dest-grid');
     const blocked=new Set(g.hand||[]);
     for(const e of g.events||[]){if(e.kind==='play')for(const c of e.cards||[])blocked.add(c);if(e.removedCard!==undefined)blocked.add(e.removedCard)}
     for(let c=0;c<52;c++){
       const button=el('button',label(c),'god-dest-card'+(c%4>1?' red':''));
       button.type='button';button.disabled=blocked.has(c);
       button.title=blocked.has(c)?'Lá không khả dụng':'Đổi thành '+label(c);
       button.addEventListener('click',()=>destination(c));grid.append(button);
     }
     picker.append(grid);
     picker.append(el('p','Lá đích phải đang ở tay đối thủ. Máy chủ sẽ kiểm tra và tráo đổi, không tạo lá trùng.','god-picker-help'));
   }
 }
 if(feedback)feedback.textContent=info;
}
function sync(next){
 if(!next?.room||next.room.mode!=='skill'){close();return}
 const id=next.room.id||'bot';
 if(lastRoom!==id){lastRoom=id;pending=null;info='';}
 context=next;
 if(pending&&(next.chosen?.length!==1||next.chosen[0]!==pending.from)&&defs[pending.skillId]?.one)pending=null;
 render();
}
function open(ctx){sync(ctx)}
window.PawGodCards={sync,open,close,targetTap,cancel,available};
})();