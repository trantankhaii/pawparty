
(() => {
'use strict';
const $=s=>document.querySelector(s);
const avatars=['🐱','🐶','🐷','🐮'];
const faces=['🐱','🐱','🐷','🐶'];
let room=null,avatar=0,bet=100,targetSeat=1,selected=[],busy=false,seen=0,botTimer=null;
function balance(coins){$('#coins').textContent=Number(coins).toLocaleString('vi-VN')}
function toast(message){
 const el=$('#toast');el.textContent=message;el.style.display='block';
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',4000);
}
function card(id){return window.PawUI.card(id,selected.includes(id))}
function label(id){return window.PawUI.label(id)}
function pick(id){
 if(room?.status!=='playing'||!room.game.hand.includes(id))return;
 selected=selected.includes(id)?selected.filter(c=>c!==id):[...selected,id];
 window.PawAudio?.sfx('select');render();
}
function target(seat){
 if(room?.status!=='playing'||![1,2,3].includes(seat))return;
 targetSeat=seat;
 $('#target').value=seat;
 window.PawScene?.highlight(seat);
 if(!window.PawGodCards?.targetTap(seat))render();
}
function render(){
 if(!room)return;
 const g=room.game,active=room.status==='playing';
 selected=selected.filter(card=>active&&g.hand.includes(card));
 window.PawScene?.sync(g.hand,selected);
 window.PawScene?.setTable(g.tableHistory);
 $('#tableComboLabel').textContent=window.PawEffects?.label(g.tableHistory.at(-1))||'';
 $('#hand').replaceChildren(...g.hand.map(id=>{
  const button=card(id);button.onclick=()=>pick(id);return button;
 }));
 $('#pile').replaceChildren(...(g.top?.cards||[]).map(card));
 $('#players').replaceChildren(...room.players.slice(1).map((player,index)=>{
  const seat=index+1,button=document.createElement('button');
  button.className='player'+(g.turn===seat?' active':'')+(targetSeat===seat?' targeted':'');
  button.dataset.seat=String(seat);
  button.textContent=faces[seat]+' '+player.name+' · '+g.counts[seat]+' lá';
  button.onclick=()=>target(seat);return button;
 }));
 const combo=window.TLMN.classify(selected);
 const chop=combo?.type==='pairs4'&&g.top&&g.last!==0&&window.TLMN.beats(combo,g.top);
 $('#play').disabled=!active||!combo||(g.turn!==0&&!chop);
 $('#pass').disabled=!active||g.turn!==0||!g.top;
 $('#selectionInfo').textContent=selected.length?(combo?window.TLMN.names[combo.type]:'Bộ bài chưa hợp lệ'):'';
 $('#status').textContent=active?(g.turn===0?'ĐẾN LƯỢT BẠN':room.players[g.turn].name+' đang nghĩ…'):'VÁN ĐÃ KẾT THÚC';
 window.PawGodCards?.sync(active?{room,chosen:[...selected],target:targetSeat,onUse:payload=>command('skill',payload)}:null);
}
function apply(next){
 const newGame=next.id!==room?.id,justFinished=next.status==='finished'&&(newGame||room?.status==='playing');
 room=next;balance(next.coins);
 if(newGame){
  seen=0;targetSeat=1;selected=[];
  window.PawEffects?.reset();window.PawScene?.resetTable();window.PawScene?.highlight(null);
  window.PawScene?.setOnTarget(target);window.PawScene?.setOnSelect(pick);window.PawScene?.setPickableSeats(null);
  window.PawScene?.setSeat(0);window.PawScene?.setSkins(room.players.map(p=>p.skinId));
  window.PawAudio?.sfx('shuffle');window.PawAudio?.startForGame();
  $('#target').innerHTML='<option value="1">Mèo Mưu Mẹo</option><option value="2">Heo Hóng Hớt</option><option value="3">Cún Cà Khịa</option>';
  $('#log').replaceChildren();$('#roomTitle').textContent=room.name;
  $('#stakeLabel').textContent=room.bet+' xu / ván • Tiến lên miền Nam • 3 bot';
  $('#lobby').hidden=true;$('#game').hidden=false;$('#end').close();
  window.PawScene?.init($('#scene')).catch(()=>toast('Không tải được cảnh 3D.'));
 }
 for(const event of room.game.events){
  if(event.id<=seen)continue;
  seen=event.id;
  if(event.kind==='play'){window.PawAudio?.sfx('play');window.PawEffects?.play(event)}
  else if(event.kind==='skill'){
   window.PawAudio?.sfx('special');window.PawSkillFX?.play(event);
   const move={hide_card:'drop',secret_swap:'swap',peek_cards:'peek',boxing:'punch',water_gun:'water',do_thanh:'play'}[event.skillId];
   if(move)window.PawScene?.act(move,event.target||1);
   if(event.skillId==='do_thanh')window.PawScene?.special('do_thanh',.9);
  }else window.PawAudio?.sfx('pass');
 }
 const result=next.privateResult;
 if(result?.revealedCards)toast('Bài đối thủ: '+result.revealedCards.map(label).join(' · '));
 if(result?.receivedCard!==undefined)toast('Nhận lá '+label(result.receivedCard));
 if(result?.removedCard!==undefined)toast('Đã loại '+label(result.removedCard));
 render();
 if(justFinished){
  window.PawScene?.highlight(null);
  const winner=room.game.winner;
  if(winner===0)window.PawEffects?.play({effectType:'victory'});
  $('#result').textContent=winner===0?'🏆 Bạn thắng rồi!':faces[winner]+' '+room.players[winner].name+' thắng!';
  $('#reward').textContent=(winner===0?'+ '+room.bet*3:'− '+room.bet)+' xu.';
  if(!$('#end').open)$('#end').showModal();
 }
}
function schedule(){
 clearTimeout(botTimer);
 if(room?.status==='playing'&&room.game.turn!==0)botTimer=setTimeout(()=>command('tick'),920);
}
async function command(route,body={}){
 if(busy){if(route==='tick')schedule();return false}
 busy=true;
 try{
  const current=room;
  const next=await window.PawOnlineAuth.request('bot/'+route,{id:current?.id,revision:current?.revision,...body});
  if(next.left){
   room=null;balance(next.coins);$('#end').close();$('#game').hidden=true;$('#lobby').hidden=false;
   window.PawScene?.highlight(null);window.PawScene?.setOnTarget(null);window.PawGodCards?.close?.();
   window.PawEffects?.reset();return true;
  }
  if(next.revision!==current?.revision||next.id!==current?.id)selected=[];
  apply(next);return true;
 }catch(error){
  if(route==='skill')throw error;
  toast(error.message);
  if(room&&route!=='state'&&/thay đổi/i.test(error.message)){
   try{apply(await window.PawOnlineAuth.request('bot/state',{id:room.id}));}catch{}
  }
  return false;
 }finally{busy=false;schedule()}
}
let starting=false;
async function start(name,previous){
 if(starting||busy)return;
 starting=true;
 try{
  await window.PawOnlineAuth.ensure();
  await command('start',{name,bet,previous,requestId:crypto.randomUUID()});
 }catch(error){toast(error.message)}
 finally{starting=false}
}
$('#avatars').replaceChildren(...avatars.map((value,i)=>{
 const button=document.createElement('button');button.textContent=value;
 button.setAttribute('aria-label',['Mèo','Chó','Heo','Bò'][i]);button.classList.toggle('active',i===avatar);
 button.onclick=()=>{avatar=i;$('#avatars').querySelectorAll('button').forEach((x,j)=>x.classList.toggle('active',j===i));$('.bigcat').textContent=value};
 return button;
}));
$('#quick').onclick=()=>{bet=100;start('Bàn tấu hài · Chơi với bot')};
$('#create').onclick=()=>$('#roomDialog').showModal();
$('#cancel').onclick=()=>$('#roomDialog').close();
$('#roomForm').onsubmit=event=>{
 event.preventDefault();bet=Number($('#stake').value);
 if(!Number.isInteger(bet)||bet<10||bet>3000)return;
 if($('#password').value)return toast('Bàn bot chỉ dành cho bạn. Hãy để trống mật khẩu.');
 $('#roomDialog').close();start($('#roomName').value.trim()||'Bàn vui vẻ');
};
$('#play').onclick=()=>{if(selected.length)command('play',{cards:[...selected]})};
$('#pass').onclick=()=>command('play',{cards:null});
$('#sort').onclick=()=>{room?.game.hand.sort((a,b)=>a-b);render()};
$('#clear').onclick=()=>{selected=[];render()};
$('#hint').onclick=()=>{
 if(room?.game.turn!==0||room.status!=='playing')return;
 const g=room.game;
 selected=window.TLMN.choices(g.hand,g.top,g.first)[0]?.cards||[];
 render();if(!selected.length)toast('Không có bộ chặn được. Hãy bỏ lượt.');
};
$('#leave').onclick=$('#home').onclick=()=>command('leave');
$('#again').onclick=()=>{if(room?.status==='finished'){bet=room.bet;start(room.name,room.id)}};
$('#invite').onclick=()=>toast('Mở Chơi online nếu muốn mời bạn.');
$('#end').addEventListener('cancel',event=>event.preventDefault());
window.localTargetChange=()=>target(Number($('#target').value));
$('#target').onchange=window.localTargetChange;
})();


