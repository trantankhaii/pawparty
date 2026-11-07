
'use strict';
(() => {
const $=id=>document.getElementById(id);
const panel=$('extraTables');
if(!panel)return;
const names={dice:'Tài Xỉu',race:'Đua ngựa',poker:'Poker Texas Hold’em',blackjack:'Xì dách',baccarat:'Baccarat'};
const rules={
 dice:'Ba xúc xắc. Xỉu 4–10, Tài 11–17. Bộ ba làm cả hai cửa thua. Thắng nhận gấp 2 lần cược.',
 race:'Chọn ngựa về nhất. Hệ số trên mỗi cửa là tổng tiền trả, gồm cả vốn cược.',
 baccarat:'Player trả 2×, Banker 1,95×, Hòa 9×. Cược Player và Banker được hoàn nếu hòa.',
 blackjack:'Rút tối đa 5 lá. So với máy theo thứ tự xì bàn, xì dách, ngũ linh, rồi đến điểm. Máy dừng từ 17; xì bàn và xì dách thắng trả 2,5×, thắng thường trả 2×, bằng nhau hoàn cược.',
 poker:'Hold’em cược cố định. Mỗi người góp 1 mức cược mở ván và có thể cược thêm tối đa 1 mức mỗi vòng. Tạm giữ 5 mức cược, hoàn phần chưa dùng khi hết ván. Chia pot khi hòa.'
};
const cardName=c=>['2','3','4','5','6','7','8','9','10','J','Q','K','A'][Math.floor(c/4)]+['♠','♣','♦','♥'][c%4];
const cards=list=>(list||[]).map(cardName).join('  ');
let room=null, busy=false, timer, generation=0, animatedRound='';
function notice(message){$('extraNotice').textContent=message}
function action(label,handler,disabled=false){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.onclick=handler;return b;
}
function line(container,message){
 const p=document.createElement('p');p.textContent=message;container.append(p);return p;
}
function render(){
 $('extraSetup').hidden=!!room;$('extraBoard').hidden=!room;
 if(!room)return;
 $('extraTitle').textContent=names[room.mode]+' · '+room.bet+' xu';
 $('extraRules').textContent=rules[room.mode];
 $('extraCode').textContent=room.id;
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
  line(content,'Chọn cửa trước khi chủ bàn bắt đầu.');
  room.choices.forEach((label,pick)=>buttons.append(action(
    (room.pick===pick?'✓ ':'')+label+(room.racePays?' · '+room.racePays[pick]+'×':''),
    send('bet',{pick}))));
  if(room.host)buttons.append(action('Chốt cược và bắt đầu',send('start'),!room.hasBets));
 }else if(room.phase==='play'){
  if(room.cards)line(content,'Bài của bạn  '+cards(room.cards));
  else line(content,'Bạn sẽ có thể đặt cược ở ván sau.');
  if(room.mode==='blackjack'){
   line(content,'Nhà cái  '+cards(room.dealer)+'  ▧');
   if(room.cards&&!room.done)buttons.append(action('Rút',send('act',{action:'hit'})),action('Dừng',send('act',{action:'stand'})));
   if(room.done)line(content,'Đang đợi những người chơi còn lại.');
  }else{
   line(content,'Bài chung  '+(cards(room.board)||'Chưa lật'));
   line(content,'Đến lượt '+room.turnName+(room.due?' · Cần theo '+room.due+' xu':''));
   if(room.yourTurn){
    buttons.append(action(room.due?'Theo cược':'Xem',send('act',{action:room.due?'call':'check'})));
    if(!room.price)buttons.append(action('Cược '+room.bet+' xu',send('act',{action:'bet'})));
    buttons.append(action('Bỏ bài',send('act',{action:'fold'})));
   }
  }
 }else{
  const r=room.result;
  if(r.dice)line(content,r.dice.map(n=>'⚀⚁⚂⚃⚄⚅'[n-1]).join('  ')+' · '+(room.choices[r.winner]||'Bộ ba'));
  if(room.mode==='race'){
   const animate=animatedRound!==room.id+room.round;
   animatedRound=room.id+room.round;
   r.order.forEach((horse,place)=>{
    const track=line(content,'🐎 '+room.choices[horse]+(place===0?' · Về nhất':''));
    if(animate&&track.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     track.animate([{transform:'translateX(0)'},{transform:'translateX('+Math.max(12,62-place*8)+'%)'},{transform:'translateX(0)'}],{duration:1350+place*120});
    }
   });
  }
  if(room.mode==='baccarat')line(content,'Player '+cards(r.player)+' · Banker '+cards(r.banker)+' · '+room.choices[r.winner]);
  if(room.mode==='blackjack'){
   line(content,'Nhà cái  '+cards(r.dealer));
   if(room.cards)line(content,'Bài của bạn  '+cards(room.cards));
  }
  if(room.mode==='poker'){
   line(content,'Bài chung  '+cards(room.board));
   line(content,r.winners.join(', ')+' thắng pot '+r.pot+' xu');
  }
  if(room.payout!==undefined)line(content,'Máy chủ đã trả '+room.payout+' xu (gồm phần hoàn cược nếu có).');
  if(room.host)buttons.append(action('Mở cược ván mới',send('next')));
 }
}
async function command(route,extra={}){
 if(busy)return;
 busy=true;
 try{
  await window.PawOnlineAuth.ensure();
  const v=await window.PawOnlineAuth.request('tables/'+route,{id:room?.id,round:room?.round,revision:room?.revision,...extra});
  notice('');
  if(v.left){try{sessionStorage.removeItem('paw-extra-table')}catch{}room=null;generation++;clearTimeout(timer);panel.close();render();return}
  const entered=!room;
  room=v;try{sessionStorage.setItem('paw-extra-table',v.id)}catch{}render();
  if(entered)poll(++generation);
 }catch(e){notice(e.message)}
 finally{busy=false}
}
async function poll(epoch){
 if(!room||epoch!==generation)return;
 try{
  const v=await window.PawOnlineAuth.request('tables/state',{id:room.id});
  if(epoch!==generation||!room)return;
  if(!busy&&v.revision!==room.revision){room=v;render()}
  const profile=await window.PawOnlineAuth.request('me');
  if(epoch===generation&&$('coins'))$('coins').textContent=profile.coins.toLocaleString('vi-VN');
 }catch(e){notice(e.message)}
 if(epoch===generation&&room)timer=setTimeout(()=>poll(epoch),1600);
}
$('openExtraTables').onclick=()=>{if(!panel.open)panel.showModal();render()};
$('extraCreate').onclick=()=>command('create',{mode:$('extraMode').value,bet:Number($('extraBet').value)});
$('extraJoin').onclick=()=>command('join',{id:$('extraJoinCode').value.trim()});
$('extraLeave').onclick=()=>room?command('leave'):panel.close();
$('extraShare').onclick=async()=>{
 if(!room)return;
 const url=new URL(location.origin);url.searchParams.set('extraTable',room.id);
 try{await navigator.clipboard.writeText(url.href);notice('Đã sao chép link mời.')}
 catch{notice(url.href)}
};
panel.addEventListener('cancel',e=>{if(room)e.preventDefault()});
let previous;try{previous=sessionStorage.getItem('paw-extra-table')}catch{}
const invite=new URLSearchParams(location.search).get('extraTable')||previous;
if(invite&&/^[a-f0-9]{12}$/.test(invite)){
 $('extraJoinCode').value=invite;
 $('openExtraTables').click();
}
})();

