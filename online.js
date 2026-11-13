(() => {
const $=s=>document.querySelector(s);let token='',room=null,timer=null,busy=false,seen=0,chosen=[],target=1,saved=null,pollEpoch=0,inFlightPoll=null,reconnectNotice=false;
const sessionKey='paw-online-guest-v2';
try{token=sessionStorage.getItem(sessionKey)||'';localStorage.removeItem('paw-online-token')}catch{}
const say=s=>{$('#onlineMessage').textContent=s};
async function api(route,body){const r=await fetch('/api/'+route,{method:body?'POST':'GET',credentials:'same-origin',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined});const v=await r.json();if(!r.ok)throw Error(v.error||'Máy chủ chưa sẵn sàng');return v;}
async function login(){if(window.PawFacebook){await window.PawFacebook.ensure();if(window.PawFacebook.required())return;}if(location.protocol==='file:')throw Error('Online cần mở địa chỉ máy chủ, không chạy từ file HTML. Xem ONLINE.md.');if(token){try{await api('me');return}catch(e){if(!e.message.includes('Phiên'))throw e;token='';try{sessionStorage.removeItem(sessionKey)}catch{}}}const u=await api('register',{name:$('#onlineName').value});token=u.token;try{sessionStorage.setItem(sessionKey,token)}catch{}}
// An authorized session can rejoin its server-owned Tiến Lên room after page reload.
// Restore same-room invite URLs, but preserve invitations to a different room.
let resumePending=false;
async function resume(){
 if(room||busy||resumePending)return false;
 const params=new URLSearchParams(location.search);
 if(params.has('extraTable'))return false;
 try{if(sessionStorage.getItem('paw-extra-table'))return false}catch{}
 // Facebook sessions use HttpOnly cookies; guest sessions use tab-scoped tokens.
 if(!token&&!window.PawFacebook)return false;
 resumePending=true;
 try{
  const profile=await api('me');
  const id=profile?.active;
  // A same-room invite survives reload; a different invite must take precedence.
  if(params.has('room')&&params.get('room')!==id)return false;
  if(!/^[0-9a-f]{12}$/.test(id||'')||room||busy)return false;
  const current=await api('room?id='+encodeURIComponent(id));
  if(room||busy||current.id!==id)return false;
  enter(current);
  return true;
 }catch{
  // Authentication/network/stale room errors must not prevent manual joining.
  return false;
 }finally{resumePending=false;}
}
window.PawOnlineAuth={ensure:login,request:api,token:()=>token,currentRoom:()=>room?.id||null,resume};
$('#online').onclick=()=>{$('#onlineDialog').showModal();window.PawRooms?.open(new URLSearchParams(location.search).get('room'));say('Chọn phòng đang chờ hoặc tạo bàn mới. Tiến lên cần 4 người. Các chế độ khác có thể bắt đầu từ 1 người.');};$('#onlineClose').onclick=()=>{window.PawRooms?.close();$('#onlineDialog').close();};$('#openRoomDirectory')?.addEventListener('click',()=>$('#online').click());
for(const mode of ['create','join','quick'])$('#net'+mode).onclick=async()=>{if(busy)return;window.PawAudio?.startForGame();busy=true;try{await login();const options={name:$('#onlineRoom').value,bet:Number($('#onlineBet').value),password:mode==='join'?$('#onlineJoinPassword').value:$('#onlinePassword').value,visibility:$('#onlineVisibility').value,mode:$('#onlineMode').value,id:$('#onlineCode').value.trim()};
if(mode==='create'&&window.PawExtraTables?.supports(options.mode)){await window.PawExtraTables.enter('create',options);return;}
if(mode==='join'&&window.PawExtraTables){const info=await fetch('/api/room-info?id='+encodeURIComponent(options.id)).then(response=>response.json());if(window.PawExtraTables.supports(info.mode)){await window.PawExtraTables.enter('join',options);return;}}
enter(await api(mode,options))}catch(e){say(e.message)}finally{busy=false}};
function updateRoom(v){
 if(v.round!==room.round){seen=0;chosen=[];window.PawScene?.resetTable();window.PawEffects?.reset();if(v.status==='playing')window.PawAudio?.sfx('shuffle');}
 room=v;
}
function enter(v){reconnectNotice=false;window.PawEffects?.reset();clearTimeout(timer);pollEpoch++;room=v;seen=v.game?.events?.at(-1)?.id||0;chosen=[];target=(v.seat+1)%4;window.PawScene?.resetTable();window.PawScene?.highlight(null);window.PawScene?.setOnTarget(seat=>{if(room?.status!=='playing'||!room.players[seat])return;target=seat;window.PawScene?.highlight(seat);if(window.PawGodCards?.targetTap(seat))return;render()});window.PawScene?.setOnSelect(id=>{if(room?.status!=='playing'||!room.game?.hand?.includes(id))return;chosen=chosen.includes(id)?chosen.filter(c=>c!==id):[...chosen,id];window.PawAudio?.sfx('select');render()});window.PawUI?.closeMenu();window.PawAudio?.sfx('shuffle');saved={};for(const id of ['play','pass','hint','sort','clear','leave','again','home','invite'])saved[id]=$('#'+id).onclick;$('#play').onclick=()=>command('play',{cards:[...chosen]});$('#pass').onclick=()=>command('play',{cards:null});$('#clear').onclick=()=>{chosen=[];render()};$('#hint').onclick=()=>{if(!room.game)return;chosen=window.TLMN.choices(room.game.hand,room.game.top,room.game.first)[0]?.cards||[];render()};$('#sort').onclick=()=>{room.game?.hand.sort((a,b)=>a-b);render()};$('#invite').onclick=()=>{const link=location.origin+'/?room='+room.id;$('#netNotice').textContent='Mã phòng: '+room.id+' · '+link;navigator.clipboard?.writeText(link).catch(()=>{})};$('#leave').onclick=leave;$('#home').onclick=leave;$('#again').onclick=leave;$('#target').onchange=()=>{target=Number($('#target').value);render()};window.PawRooms?.close();$('#onlineDialog').close();$('#lobby').hidden=true;$('#game').hidden=false;$('#end').close();$('#netNotice').hidden=false;render();window.PawScene?.init($('#scene')).then(()=>window.PawScene.sync(room.game?.hand||[])).catch(()=>{});poll(pollEpoch);}
function resetRoom(message){handGesture=null;reconnectNotice=false;pollEpoch++;clearTimeout(timer);timer=null;room=null;chosen=[];$('#onlineReady').hidden=true;$('#game').classList.remove('online-round-ended','online-idle');if(saved){for(const id of ['play','pass','hint','sort','clear','leave','again','home','invite'])$('#'+id).onclick=saved[id];$('#target').onchange=window.localTargetChange;saved=null;}$('#game').hidden=true;$('#lobby').hidden=false;$('#netNotice').hidden=true;$('#end').close();window.PawScene?.setOnSelect(null);window.PawScene?.setOnTarget(null);window.PawScene?.highlight(null);window.PawScene?.resetTable();window.PawUI?.closeMenu();window.PawGodCards?.close?.();if(message){say(message);if(!$('#onlineDialog').open)$('#onlineDialog').showModal();window.PawRooms?.open()}}
async function poll(epoch){
 if(!room||epoch!==pollEpoch||inFlightPoll===epoch)return;
 inFlightPoll=epoch;
 const id=room.id;
 try{
  const v=await api('room?id='+encodeURIComponent(id));
  if(!room||epoch!==pollEpoch||room.id!==id)return;
  if(v.revision>=room.revision){
   updateRoom(v);
   render();
   const profile=await api('me');
   if(room?.id===id&&epoch===pollEpoch){
    $('#coins').textContent=profile.coins.toLocaleString('vi-VN');
    if(reconnectNotice){
     if($('#netNotice').textContent.includes('đang thử kết nối lại')){
      $('#netNotice').textContent='Kết nối đã được khôi phục.';
     }
     reconnectNotice=false;
    }
   }
  }
 }catch(e){
  if(!room||epoch!==pollEpoch||room.id!==id)return;
  if(/không ở phòng|không tìm thấy phòng/i.test(e.message)){
   resetRoom('Phiên phòng cũ không còn hợp lệ. Thiết bị này có phiên khách riêng; hãy vào phòng bằng mã mời.');
   return;
  }
  reconnectNotice=true;
  $('#netNotice').textContent=e.message+' · đang thử kết nối lại';
 }finally{
  if(inFlightPoll===epoch)inFlightPoll=null;
  if(room?.id===id&&epoch===pollEpoch){
   clearTimeout(timer);
   timer=setTimeout(()=>poll(epoch),1200);
  }
 }
}
function refreshVisibleRoom(){
 if(!room||document.hidden)return;
 clearTimeout(timer);
 timer=null;
 if(inFlightPoll!==pollEpoch)void poll(pollEpoch);
}
window.addEventListener?.('focus',refreshVisibleRoom);
window.addEventListener?.('online',refreshVisibleRoom);
document.addEventListener?.('visibilitychange',refreshVisibleRoom);
async function command(route,payload){if(!room||busy)return;busy=true;try{const v=await api(route,{...payload,id:room.id,revision:room.revision});if(!room)return;if(v.revision>=room.revision)updateRoom(v);chosen=[];render();if(v.privateResult){const pr=v.privateResult;$('#netNotice').textContent=pr.revealedCards?'Bạn nhìn thấy: '+pr.revealedCards.map(label).join(' · '):pr.receivedCard!==undefined?'Đã đổi và nhận '+label(pr.receivedCard):pr.transformedTo!==undefined?'Đỗ Thánh: '+label(pr.transformedTo):pr.removedCard!==undefined?'Súng nước loại lá '+label(pr.removedCard):pr.cards?'Bài nhìn trộm: '+pr.cards.map(label).join(' · '):'Thần Bài đã kích hoạt'}return true}catch(e){$('#netNotice').textContent=e.message;return false}finally{busy=false}}
async function leave(){if(busy||!room)return;busy=true;try{await api('leave',{id:room.id});resetRoom()}catch(e){if(/không ở phòng|không tìm thấy phòng/i.test(e.message))resetRoom('Bạn không còn ở phòng cũ. Hãy tham gia lại bằng mã phòng.');else $('#netNotice').textContent=e.message}finally{busy=false}}
function label(c){return ['3','4','5','6','7','8','9','10','J','Q','K','A','2'][Math.floor(c/4)]+['♠','♣','♦','♥'][c%4]}
function card(c,selectable){const b=window.PawUI?.card?.(c,chosen.includes(c)&&selectable)||document.createElement('button');if(!b.dataset?.card){b.className='card'+(c%4>1?' red':'')+(chosen.includes(c)&&selectable?' selected':'');b.textContent=label(c);}if(selectable)b.onclick=e=>{if(e?.detail===0||Date.now()>suppressTouchClickUntil)toggleCardSelection(c)};return b}
// Gesture controller is presentation-only. Server validates every played combination.
// Touch selects a card on pointer-up, or sweeps across multiple cards in one gesture.
// DOM selection is updated without rebuilding the hand mid-gesture.
let handGesture=null,suppressTouchClickUntil=0;
function toggleCardSelection(c){
 if(!room||room.status!=='playing'||!room.game?.hand.includes(c))return;
 chosen=chosen.includes(c)?chosen.filter(x=>x!==c):[...chosen,c];
 window.PawAudio?.sfx('select');
 render();
}
function gestureCardAt(x,y){
 const hit=document.elementFromPoint?.(x,y);
 const card=hit?.closest?.('#hand [data-card]');
 const id=Number(card?.dataset?.card);
 return card&&Number.isInteger(id)&&room?.game?.hand.includes(id)?id:null;
}
function startHandGesture(e){
 if(e.pointerType!=='touch'||!room||room.status!=='playing'||handGesture)return;
 const id=gestureCardAt(e.clientX,e.clientY);
 if(id===null)return;
 handGesture={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,
  visited:new Set([id]),startCard:id,dragged:false};
 e.preventDefault();
 $('#hand').setPointerCapture?.(e.pointerId);
}
function moveHandGesture(e){
 const g=handGesture;
 if(!g||e.pointerId!==g.pointerId)return;
 if(Math.hypot(e.clientX-g.startX,e.clientY-g.startY)>9)g.dragged=true;
 if(!g.dragged)return;
 const id=gestureCardAt(e.clientX,e.clientY);
 if(id===null||g.visited.has(id))return;
 g.visited.add(id);
 // Give immediate feedback without re-creating nodes and losing pointer capture.
 const card=$('#hand').querySelector?.('[data-card="'+id+'"]');
 card?.classList?.add('gesture-preview');
 e.preventDefault();
}
function endHandGesture(e){
 const g=handGesture;
 if(!g||e.pointerId!==g.pointerId)return;
 handGesture=null;
 suppressTouchClickUntil=Date.now()+700;
 e.preventDefault();
 const selected=g.dragged?[...g.visited]:[g.startCard];
 if(g.dragged){
  // Drag is additive. A tap is a toggle. Invalid combos remain unplayable.
  for(const id of selected)if(!chosen.includes(id))chosen.push(id);
  window.PawAudio?.sfx('select');
  render();
 }else toggleCardSelection(g.startCard);
}
$('#hand').addEventListener?.('pointerdown',startHandGesture);
$('#hand').addEventListener?.('pointermove',moveHandGesture);
$('#hand').addEventListener?.('pointerup',endHandGesture);
$('#hand').addEventListener?.('pointercancel',e=>{if(handGesture?.pointerId===e.pointerId){handGesture=null;render()}});

// Preserve card nodes across polling/selection when the actual hand is unchanged.
// Avoid losing pointer capture, focus and touch targets every 1.2 seconds.
function syncHandCards(hand){
 const host=$('#hand'),nodes=[...host.children];
 if(nodes.length!==hand.length||nodes.some((node,i)=>Number(node.dataset.card)!==hand[i])){
  host.replaceChildren(...hand.map(c=>card(c,true)));
  return;
 }
 for(const node of nodes){
  const selected=chosen.includes(Number(node.dataset.card));
  node.classList.toggle('selected',selected);
  node.setAttribute?.('aria-pressed',String(selected));
 }
}
function playerLabel(p){return p.name+(p.guestId?' #'+p.guestId:'')}
function render(){
 const finished=room.status==='finished', active=room.status==='playing', me=room.seat;
 const g=active?room.game:null;
 // A skill can replace/remove a selected card between polls.
 chosen=chosen.filter(card=>g?.hand.includes(card));
 window.PawScene?.setPickableSeats(active?room.players.map((_,seat)=>seat).filter(seat=>seat!==me):[]);
 if(!active)window.PawScene?.highlight(null);
 const ready=$('#onlineReady');
 ready.hidden=!room.canReady;
 ready.disabled=room.ready;
 ready.textContent=room.ready?'Đã sẵn sàng':'Sẵn sàng';
 ready.onclick=()=>command('ready',{round:room.round});
 $('#game').classList.toggle('online-round-ended',finished);
 $('#game').classList.toggle('online-idle',!active);if(!room.players[target]||target===me){target=room.players.findIndex((p,i)=>p&&i!==me);if(target<0)target=(me+1)%4;}$('#roomTitle').textContent=room.name;$('#stakeLabel').textContent='ONLINE · '+(room.mode==='skill'?'THẦN BÀI':room.mode==='classic'?'CHUẨN':'CỔ ĐIỂN')+' · '+room.bet+' xu · '+room.players.length+'/4 · '+room.id;$('#status').textContent=finished?'':!g?'Đang chờ đủ 4 người':g.turn===me?'ĐẾN LƯỢT BẠN':playerLabel(room.players[g.turn])+' đang đánh';$('#players').replaceChildren();$('#target').replaceChildren();for(let rel=1;rel<=3;rel++){const i=(me+rel)%4,p=room.players[i];const b=document.createElement('button');b.className='player'+(i===target?' targeted':'');b.dataset.seat=String(i);b.textContent=p?playerLabel(p)+' · '+ (g?g.counts[i]+' lá':'Đang chờ'):'Ghế trống';if(p?.avatar&&/^https:\/\//.test(p.avatar)){const image=document.createElement('img');image.className='fb-player-photo';image.alt='';image.referrerPolicy='no-referrer';image.src=p.avatar;b.prepend(image);}b.onclick=()=>{if(window.PawGodCards?.targetTap(i))return;target=i;render()};$('#players').append(b);if(p){const opt=document.createElement('option');opt.value=i;opt.textContent=playerLabel(p);$('#target').append(opt)}}$('#target').value=target;syncHandCards(g?.hand||[]);$('#pile').replaceChildren(...(g?.top?.cards||[]).map(c=>card(c,false)));const combo=g&&window.TLMN?.classify(chosen);$('#selectionInfo').textContent=chosen.length?(combo?window.TLMN.names[combo.type]+' · '+chosen.length+' lá':'Bộ bài chưa hợp lệ'):'Chạm các lá trên tay để chọn bộ, vuốt ngang nếu cần';if(finished)window.PawEffects?.reset();const isSkill=room.mode==='skill';window.PawGodCards?.sync(isSkill?{room,chosen:[...chosen],target,onUse:payload=>command('skills/use',payload)}:null);const canChop=combo?.type==='pairs4'&&g.top&&g.last!==me&&window.TLMN.beats(combo,g.top);$('#play').disabled=!active||!combo||(g.turn!==me&&!canChop);$('#pass').disabled=!active||g.turn!==me||!g.top;window.PawScene?.sync(g?.hand||[],chosen);window.PawScene?.setSeat?.(me);window.PawScene?.setSkins?.(room.players.map(p=>p.skinId||'gamer_hoodie'));window.PawScene?.setTable(g?.tableHistory||[],true);const last=g?.tableHistory?.at(-1);const marker=$('#tableComboLabel');if(marker)marker.textContent=last?(window.PawEffects?.label(last)||''):' ';for(const e of g?.events||[]){if(e.id<=seen)continue;seen=e.id;if(e.kind==='play'){window.PawAudio?.sfx('play');window.PawEffects?.play(e);}else if(e.kind==='pass')window.PawAudio?.sfx('pass');else if(e.kind==='forced_pass'){window.PawAudio?.sfx('pass');$('#netNotice').textContent=playerLabel(room.players[e.actor])+' bị Đấm bốc — BUỘC BỎ LƯỢT!';window.PawScene?.act('react',(e.actor-me+4)%4);}if(e.kind==='skill'){window.PawAudio?.sfx('special');window.PawSkillFX?.play(e);const move={hide_card:'drop',secret_swap:'swap',peek_cards:'peek',boxing:'punch',water_gun:'water',do_thanh:'play'}[e.skillId]||'play';const relative=Number.isInteger(e.target)?(e.target-me+4)%4:1;if(e.actor===me)window.PawScene?.act(move,relative||1);else if(relative>0)window.PawScene?.act('react',relative);if(e.skillId==='do_thanh')window.PawScene?.special?.('do_thanh',1);if(!Number.isInteger(e.target))$('#netNotice').textContent=playerLabel(room.players[e.actor])+' sử dụng '+e.skillId;}if(Number.isInteger(e.target)&&room.players[e.target]){const rel=(e.target-me+4)%4;$('#netNotice').textContent=playerLabel(room.players[e.actor])+' → '+playerLabel(room.players[e.target])+': '+(e.skillId||e.kind);if(e.kind!=='skill'){if(e.actor===me)window.PawScene?.act(e.kind,rel||1);else if(rel>0)window.PawScene?.act('react',rel)}}}}
const invite=new URLSearchParams(location.search).get('room');if(invite){$('#onlineCode').value=invite;$('#online').click()}
setTimeout(resume,0);
})();


