
'use strict';
(() => {
const $=id=>document.getElementById(id);
const panel=$('extraGame');
if(!panel)return;
const names={dice:'Tài Xỉu',race:'Đua ngựa',poker:'Poker Texas Hold’em',blackjack:'Xì dách',baccarat:'Baccarat'};
const rules={
 dice:'Ba xúc xắc. Xỉu 4–10, Tài 11–17. Bộ ba làm cả hai cửa thua. Thắng nhận gấp 2 lần cược.',
 race:'Chạm vào model ngựa để khóa cược và theo camera ngựa đó. Đường đua 5 km, thời gian mô phỏng rút gọn. Hệ số trả thưởng gồm vốn cược.',
 baccarat:'Player trả 2×, Banker 1,95×, Hòa 9×. Cược Player và Banker được hoàn nếu hòa.',
 blackjack:'Rút tối đa 5 lá. So với máy theo thứ tự xì bàn, xì dách, ngũ linh, rồi đến điểm. Máy dừng từ 17; xì bàn và xì dách thắng trả 2,5×, thắng thường trả 2×, bằng nhau hoàn cược.',
 poker:'Hold’em cược cố định. Mỗi người góp 1 mức cược mở ván và có thể cược thêm tối đa 1 mức mỗi vòng. Tạm giữ 5 mức cược, hoàn phần chưa dùng khi hết ván. Chia pot khi hòa.'
};
const cardName=c=>['2','3','4','5','6','7','8','9','10','J','Q','K','A'][Math.floor(c/4)]+['♠','♣','♦','♥'][c%4];
const cards=list=>(list||[]).map(cardName).join('  ');
let room=null, busy=false, timer, generation=0, stage=null, inspected='';
let lastBalanceAt=0;
let diceKey='',diceReadyAt=0,diceShowAt=0,diceEffect='',diceTimer;
function notice(message){$('extraNotice').textContent=message}
function action(label,handler,disabled=false){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.onclick=handler;return b;
}
function line(container,message){
 const p=document.createElement('p');p.textContent=message;container.append(p);return p;
}
function cardRow(container,label,list,hidden=false){
 const row=document.createElement('div');row.className='extra-cards';
 const title=document.createElement('b');title.textContent=label;row.append(title);
 for(const id of list||[]){
  const card=window.PawUI?.card?.((id+48)%52)||document.createElement('span');
  if(card.tagName==='BUTTON'){card.disabled=true;card.tabIndex=-1;}
  if(!card.textContent)card.textContent=cardName(id);
  row.append(card);
 }
 if(hidden){const back=document.createElement('span');back.className='extra-card-back';back.textContent='◆';row.append(back)}
 container.append(row);
}
function diceTiming(){
 const key=room.id+'-'+room.round+'-'+room.phase;
 if(key!==diceKey){
  diceKey=key;
  diceReadyAt=Date.now()+(room.shakeRemaining||0);
  diceShowAt=Date.now()+780;
  clearTimeout(diceTimer);
  if(room.phase==='shake'||room.phase==='result'){
   const delay=room.phase==='shake'?(room.shakeRemaining||0):780;
   diceTimer=setTimeout(render,delay+35);
  }
 }
}
function diceFeedback(won){
 if(diceEffect===diceKey)return;
 diceEffect=diceKey;
 window.PawAudio?.sfx(won?'dice-win':'dice-loss');
 const effect=document.createElement('div');
 effect.className=won?'dice-celebration':'dice-disappoint';
 effect.setAttribute('aria-hidden','true');
 if(won){
  for(let i=0;i<42;i++){
   const bit=document.createElement('i');
   const side=i%2?-1:1;
   bit.style.setProperty('--launch',side>0?'8%':'92%');
   bit.style.setProperty('--dx',side*(100+(i*73)%260)+'px');
   bit.style.setProperty('--spin',(i*137)%720+'deg');
   bit.style.setProperty('--hue',(i*47)%360);
   bit.style.animationDelay=(i%6)*20+'ms';
   effect.append(bit);
  }
 }else effect.textContent='☁';
 panel.append(effect);
 setTimeout(()=>effect.remove(),1600);
}
function render(){
 if(!room)return;
 stage?.sync(room);
 if(room.mode==='dice')diceTiming();
 $('extraTitle').textContent=(room.name||names[room.mode])+' · '+names[room.mode];
 $('extraRules').textContent=rules[room.mode];
 $('extraCode').textContent='ONLINE · '+room.bet+' xu · '+room.players.filter(p=>!p.bot).length+'/5 · '+room.id;
 const players=$('extraPlayers');
 players.replaceChildren();
 for(const p of room.players){
  const detail=p.folded?' · Bỏ bài':p.done?' · Đã dừng':p.bet?' · '+p.bet:' · Chờ cược';
  line(players,p.name+detail+(p.cards?' · '+cards(p.cards):''));
 }
 const content=$('extraContent'),buttons=$('extraActions');
 content.replaceChildren();buttons.replaceChildren();
 const send=(route,extra)=>()=>command(route,extra);
 if(room.phase==='open'){
  const spatial=!!stage&&['blackjack','poker','baccarat'].includes(room.mode);
  if(room.mode==='race'&&stage){
   line(content,room.pick===undefined?'Chạm trực tiếp một con ngựa để chọn.':'Đang theo '+room.choices[room.pick]+' · Trả '+room.racePays[room.pick]+'× nếu về nhất.');
   if(room.pick===undefined)line(content,room.racePays.map((n,i)=>'Ngựa '+(i+1)+': '+n+'×').join(' · '));
   if(room.host)buttons.append(action('Bắt đầu',send('start'),!room.hasBets));
   return;
  }
  if(spatial){line(content,room.hasBets&&room.host?'Chạm ô CHIA BÀI để bắt đầu.':'Chạm ô cược trên mặt bàn.');return}
  line(content,room.mode==='dice'&&room.pick!==undefined?'Đã khóa cửa '+room.choices[room.pick]+'.':'Chọn cửa trước khi chủ bàn bắt đầu.');
  room.choices.forEach((label,pick)=>buttons.append(action(
    (room.pick===pick?'✓ ':'')+label+(room.racePays?' · '+room.racePays[pick]+'×':''),
    send('bet',{pick}),room.mode==='dice'&&room.pick!==undefined)));
  if(room.host)buttons.append(action(room.mode==='dice'?'Chốt bàn và lắc':'Chốt cược và bắt đầu',send('start'),!room.hasBets));
 }else if(room.phase==='racing'){
  line(content,room.race.startIn?'Chuẩn bị xuất phát…':'Đường đua 5 km · '+room.race.progress.filter(p=>p>=1).length+'/6 ngựa đã cán đích');
 }else if(room.phase==='shake'){
  const waiting=Date.now()<diceReadyAt;
  line(content,waiting?'Nhà cái đang gom và lắc xúc xắc…':'Đã lắc xong. Chờ người chơi mở bầu.');
  if(room.pick!==undefined)buttons.append(action('Mở bầu xúc xắc',send('reveal'),waiting));
 }else if(room.phase==='play'){
  if(room.cards&&!stage)cardRow(content,'Bài của bạn',room.cards);
  else if(room.cards)line(content,inspected?'Đang xem '+inspected:'Chạm từng lá trên tay để xem.');
  else line(content,'Bạn sẽ có thể đặt cược ở ván sau.');
  if(room.mode==='blackjack'){
   if(!stage)cardRow(content,'Nhà cái',room.dealer,true);
   else if(room.cards&&!room.done)line(content,'Chạm cọc bài đỏ để rút, hoặc chạm thẻ bên phải để dừng.');
   if(!stage&&room.cards&&!room.done)buttons.append(action('Rút',send('act',{action:'hit'})),action('Dừng',send('act',{action:'stand'})));
   if(room.done)line(content,'Đang đợi những người chơi còn lại.');
  }else{
   if(!stage)cardRow(content,'Bài chung',room.board);
   line(content,'Đến lượt '+room.turnName+(room.due?' · Cần theo '+room.due+' xu':''));
   if(stage&&room.yourTurn)line(content,'Chạm thẻ hành động trên bàn.');
   if(!stage&&room.yourTurn){
    buttons.append(action(room.due?'Theo cược':'Xem',send('act',{action:room.due?'call':'check'})));
    if(!room.price)buttons.append(action('Cược '+room.bet+' xu',send('act',{action:'bet'})));
    buttons.append(action('Bỏ bài',send('act',{action:'fold'})));
   }
  }
 }else{
  const r=room.result;
  if(r.dice){
   if(Date.now()<diceShowAt){line(content,'Nhà cái đang mở bầu…');return}
   line(content,r.dice.map(n=>'⚀⚁⚂⚃⚄⚅'[n-1]).join('  ')+' · '+(room.choices[r.winner]||'Bộ ba'));
   if(room.pick!==undefined){
    const won=room.payout>0;
    line(content,won?'Bạn thắng +'+(room.payout-room.bet)+' xu':'Bạn thua −'+room.bet+' xu').className=won?'dice-winner':'dice-loser';
    diceFeedback(won);
   }
  }
  if(room.mode==='race')line(content,'Về nhất: '+room.choices[r.winner]+' · Thứ tự: '+r.order.map(i=>i+1).join(' → '));
  if(room.mode==='baccarat'){
   if(!stage){cardRow(content,'Player',r.player);cardRow(content,'Banker',r.banker)}
   else line(content,inspected?'Đang xem '+inspected:'Bài Player ở hàng trên, Banker ở hàng dưới. Chạm một lá để xem.');
   line(content,'Kết quả: '+room.choices[r.winner]);
  }
  if(room.mode==='blackjack'){
   if(!stage){cardRow(content,'Nhà cái',r.dealer);if(room.cards)cardRow(content,'Bài của bạn',room.cards)}
   else if(inspected)line(content,'Đang xem '+inspected);
  }
  if(room.mode==='poker'){
   cardRow(content,'Bài chung',room.board);
   line(content,r.winners.join(', ')+' thắng pot '+r.pot+' xu');
  }
  if(room.payout!==undefined&&!r.dice)line(content,'Máy chủ đã trả '+room.payout+' xu (gồm phần hoàn cược nếu có).');
  if(room.host){
   if(stage&&['blackjack','poker','baccarat'].includes(room.mode))line(content,'Chạm thẻ VÁN MỚI trên bàn để chơi tiếp.');
   else buttons.append(action('Mở cược ván mới',send('next')));
  }
 }
}
function showRoom(v){
 room=v;inspected='';
 try{sessionStorage.setItem('paw-extra-table',v.id)}catch{}
 window.PawRooms?.close();$('onlineDialog').close();
 $('lobby').hidden=true;panel.hidden=false;panel.dataset.mode=v.mode;
 render();
 const epoch=++generation;
 window.PawTableStage?.open($('extraScene'),v.mode,(action,label)=>{
  if(epoch!==generation||!room)return;
  if(action==='horse'&&room.phase==='open'&&room.pick===undefined){window.PawAudio?.sfx('select');void command('bet',{pick:label});}
  else if(action==='table-action'){
   const {action:route,arg}=label;window.PawAudio?.sfx(route==='start'?'shuffle':'select');
   void command(route,route==='bet'?{pick:arg}:route==='act'?{action:arg}:{});
  }
  else if(action==='inspect'){inspected=label;window.PawAudio?.sfx('select');render()}
  else if(room.mode==='blackjack'&&room.phase==='play'&&room.cards&&!room.done){
   inspected='';window.PawAudio?.sfx('play');void command('act',{action});
  }
 }).then(scene=>{
  if(epoch!==generation||!room)return;
  stage=scene;panel.classList.toggle('has-card-stage',!!scene&&['blackjack','poker','baccarat'].includes(v.mode));render();
 }).catch(()=>{});
 poll(epoch);
}
window.PawExtraTables={
 supports:mode=>Object.hasOwn(names,mode),label:mode=>Object.hasOwn(names,mode)?names[mode]:'',
 async enter(route,options){showRoom(await window.PawOnlineAuth.request('tables/'+route,options))}
};
async function command(route,extra={}){
 if(busy)return;
 busy=true;
 try{
  await window.PawOnlineAuth.ensure();
  const v=await window.PawOnlineAuth.request('tables/'+route,{id:room?.id,round:room?.round,revision:room?.revision,...extra});
  notice('');
  if(v.left){try{sessionStorage.removeItem('paw-extra-table')}catch{}room=null;generation++;clearTimeout(timer);clearTimeout(diceTimer);window.PawTableStage?.close();stage=null;panel.classList.remove('has-card-stage');panel.hidden=true;$('lobby').hidden=false;return}
  room=v;render();
 }catch(e){notice(e.message)}
 finally{busy=false}
}
async function poll(epoch){
 if(!room||epoch!==generation)return;
 try{
  const v=await window.PawOnlineAuth.request('tables/state',{id:room.id});
  if(epoch!==generation||!room)return;
  if(!busy&&(v.revision!==room.revision||v.phase==='racing')){room=v;render()}
  if(Date.now()-lastBalanceAt>4500&&v.phase!=='racing'){
   lastBalanceAt=Date.now();
   window.PawOnlineAuth.request('me').then(profile=>{
    if(epoch===generation&&$('coins'))$('coins').textContent=profile.coins.toLocaleString('vi-VN');
   }).catch(()=>{});
  }
 }catch(e){notice(e.message)}
 if(epoch===generation&&room)timer=setTimeout(()=>poll(epoch),room.phase==='racing'?650:1500);
}
$('extraLeave').onclick=()=>command('leave');
$('extraFullscreen').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
  else notice('Trình duyệt này chưa hỗ trợ toàn màn hình.');
 }catch{notice('Không thể bật toàn màn hình.')}
};
$('extraShare').onclick=async()=>{
 if(!room)return;
 const url=new URL(location.origin);url.searchParams.set('extraTable',room.id);
 try{await navigator.clipboard.writeText(url.href);notice('Đã sao chép link mời.')}
 catch{notice(url.href)}
};

let previous;try{previous=sessionStorage.getItem('paw-extra-table')}catch{}
const invite=new URLSearchParams(location.search).get('extraTable')||previous;
if(invite&&/^[a-f0-9]{12}$/.test(invite)){
 $('online').click();
 $('onlineCode').value=invite;
 window.PawRooms?.showPanel('join');
}
})();

