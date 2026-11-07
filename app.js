(() => {
'use strict';
const $=s=>document.querySelector(s), avatars=['🐱','🐶','🐷','🐮'];
let wallet=10000;try{const saved=Number(localStorage.getItem('paw-coins'));if(localStorage.getItem('paw-coins')!==null&&Number.isFinite(saved)&&saved>=0)wallet=saved}catch{}
let targetSeat=1,evidence=[false,false,false,false];
let avatar=0,hands=[],turn=0,top=null,last=0,passes=0,selected=[],running=false,bet=100,round=0,used=new Set(),logs=[],firstMove=true,tablePlays=[],playSerial=0;
const passed=new Set();
const botGod={used:{},lastUse:{},personalTurns:0,discard:[],skipTurns:[0,0,0,0]};
let equippedGod=['hide_card'];
const godDefinitions={
 hide_card:{max:2,cool:3},secret_swap:{max:1,cool:5},peek_cards:{max:2,cool:4},
 boxing:{max:2,cool:3},water_gun:{max:2,cool:3},do_thanh:{max:1,cool:0}
};
function refreshGodButton(){
 if(!running){window.PawGodCards?.close?.();return;}
 const g={hand:[...hands[0]],counts:hands.map(h=>h.length),turn,first:firstMove,equippedSkills:[...equippedGod],
  skillState:{used:{...botGod.used},lastUse:{...botGod.lastUse},personalTurns:botGod.personalTurns,skipTurns:botGod.skipTurns[0]},events:tablePlays};
 window.PawGodCards?.sync({room:{id:'bot-'+round,mode:'skill',status:'playing',seat:0,revision:round,players:names.map(name=>({name})),game:g},
  chosen:[...selected],target:targetSeat,onUse:async payload=>useBotGod(payload)});
}
function useBotGod({skillId,targetSeat:against,fromCard,toCard}){
 const def=godDefinitions[skillId];
 if(!running||turn!==0||firstMove||!def||!equippedGod.includes(skillId))throw Error('Thần Bài chưa khả dụng.');
 const count=botGod.used[skillId]||0;
 if(count>=def.max)throw Error('Đã sử dụng hết lượt Thần Bài này.');
 if(botGod.personalTurns-(botGod.lastUse[skillId]??-Infinity)<def.cool)throw Error('Thần Bài đang hồi chiêu.');
 const requiresTarget=['secret_swap','peek_cards','boxing','water_gun'].includes(skillId);
 if(requiresTarget&&(![1,2,3].includes(against)||!hands[against]?.length))throw Error('Chọn một đối thủ còn bài.');
 if(['hide_card','secret_swap','do_thanh'].includes(skillId)&&!hands[0].includes(fromCard))throw Error('Chọn lá đang cầm trên tay.');
 if(skillId==='water_gun'&&hands[against].length<2)throw Error('Không thể xóa lá cuối cùng của đối thủ.');
 let msg='',removedCard=null;
 if(skillId==='hide_card'){
   if(hands[0].length<2)throw Error('Không thể giấu lá bài cuối.');
   hands[0]=hands[0].filter(c=>c!==fromCard);botGod.discard.push(fromCard);msg='Bạn đã giấu '+label(fromCard);
 }else if(skillId==='secret_swap'){
   const index=Math.floor(Math.random()*hands[against].length),other=hands[against][index];
   hands[against][index]=fromCard;hands[0][hands[0].indexOf(fromCard)]=other;
   hands[0].sort((a,b)=>a-b);hands[against].sort((a,b)=>a-b);msg='Đổi lén thành công: nhận '+label(other);
 }else if(skillId==='peek_cards'){
   const shuffled=[...hands[against]].sort(()=>Math.random()-.5);
   msg=names[against]+': '+shuffled.slice(0,3).map(label).join(' · ');
 }else if(skillId==='do_thanh'){
   if(!Number.isInteger(toCard)||toCard<0||toCard>51||hands[0].includes(toCard))throw Error('Lá đích không hợp lệ.');
   against=hands.findIndex((h,i)=>i!==0&&h.includes(toCard));
   if(against<0)throw Error('Lá đích đã được đánh ra hoặc đã bị giấu.');
   hands[against][hands[against].indexOf(toCard)]=fromCard;
   hands[0][hands[0].indexOf(fromCard)]=toCard;
   hands[0].sort((a,b)=>a-b);hands[against].sort((a,b)=>a-b);
   msg='Đỗ Thánh biến '+label(fromCard)+' thành '+label(toCard);
 }else msg=skillId==='boxing'?'Đấm bốc!':'Súng nước!';
 botGod.used[skillId]=count+1;
 botGod.lastUse[skillId]=botGod.personalTurns;
 if(skillId==='boxing'){
   botGod.skipTurns[against]=Math.min(2,(botGod.skipTurns[against]||0)+1);
   msg=names[against]+' sẽ buộc bỏ lượt tiếp theo!';
   window.PawScene?.act('punch',against);
 }else if(skillId==='water_gun'){
   const index=Math.floor(Math.random()*hands[against].length),lost=hands[against].splice(index,1)[0];
   botGod.discard.push(lost);removedCard=lost;msg=names[against]+' mất '+label(lost)+' vì súng nước!';
   window.PawScene?.act('water',against);
 }
 if(skillId==='do_thanh')window.PawScene?.special?.('do_thanh',.9);
 window.PawAudio?.sfx(skillId==='do_thanh'?'special':'interact');window.PawSkillFX?.play({skillId,actor:0,target:against,removedCard});
 selected=[];render();toast(msg);return true;
}

const names=['Bạn','Mèo Mưu Mẹo','Heo Hóng Hớt','Cún Cà Khịa'],faces=['🐱','🐱','🐷','🐶'];
function coins(){ $('#coins').textContent=wallet.toLocaleString('vi-VN');try{localStorage.setItem('paw-coins',wallet)}catch{}}
function toast(s){$('#toast').textContent=s;$('#toast').style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').style.display='none',4000)}
function log(s){logs.unshift(s);$('#log').replaceChildren(...logs.slice(0,5).map(t=>{let d=document.createElement('div');d.textContent=t;return d}))}
function label(c){return ['3','4','5','6','7','8','9','10','J','Q','K','A','2'][Math.floor(c/4)]+' '+['♠','♣','♦','♥'][c%4]}
function card(c){if(window.PawUI?.card)return window.PawUI.card(c);let b=document.createElement('button');b.className='card'+(c%4>1?' red':'');b.innerHTML='<span>'+label(c).split(' ')[0]+'</span><span>'+label(c).split(' ')[1]+'</span>';b.setAttribute('aria-label',label(c));return b}
function render(){window.PawScene?.sync(hands[0],selected);window.PawScene?.setTable(tablePlays);const comboLabel=$('#tableComboLabel');if(comboLabel)comboLabel.textContent=tablePlays.length?(window.PawEffects?.label(tablePlays.at(-1))||''):''; $('#hand').replaceChildren(...hands[0].map(c=>{let b=card(c);b.classList.toggle('selected',selected.includes(c));b.onclick=()=>{selected=selected.includes(c)?selected.filter(x=>x!==c):[...selected,c];window.PawAudio?.sfx('select');render()};return b}));$('#players').replaceChildren(...[1,2,3].map(i=>{let d=document.createElement('div');d.className='player'+(turn===i?' active':'')+(targetSeat===i?' targeted':'');d.dataset.seat=String(i);d.onclick=()=>{if(window.PawGodCards?.targetTap(i))return;targetSeat=i;$('#target').value=i;render()};d.innerHTML='<span>'+faces[i]+'</span>'+names[i]+'<small>'+hands[i].length+' lá · BOT</small>';return d}));$('#status').textContent=running?(turn===0?'ĐẾN LƯỢT BẠN':names[turn]+' đang nghĩ…'):'VÁN ĐÃ KẾT THÚC';$('#pile').replaceChildren(...(top?top.cards.map(card):[]));const combo=window.TLMN.classify(selected);const outOfTurn=combo?.type==='pairs4'&&top&&last!==0&&window.TLMN.beats(combo,top);$('#play').disabled=!running||(!outOfTurn&&turn!==0)||!combo;$('#pass').disabled=!running||turn!==0||!top;$('#selectionInfo').textContent=selected.length?(combo?window.TLMN.names[combo.type]+' · '+selected.length+' lá':'Bộ bài chưa hợp lệ'):'Chạm nhiều lá để chọn đôi, sám hoặc sảnh';refreshGodButton();}
let previousWinner = null, starting = false;
async function start(starter = null){if(starting||running)return;starting=true;try{await window.PawFacebook?.ensure()}catch(e){toast(e.message);return}finally{starting=false}botGod.used={};botGod.lastUse={};botGod.personalTurns=0;botGod.discard=[];botGod.skipTurns=[0,0,0,0];equippedGod=[...(window.PawShop?.current?.()?.inventory?.equippedSkills||['hide_card'])];window.PawGodCards?.close?.();let ownSkin='gamer_hoodie';try{ownSkin=localStorage.getItem('paw-v9-equipped-skin')||ownSkin}catch{}window.PawScene?.setSeat?.(0);window.PawScene?.setSkins?.([ownSkin,'shadow_agent','bear_pajamas','hacker_neon']);window.PawAudio?.startForGame();window.PawEffects?.reset();if(wallet<bet)return toast('Bạn không đủ xu cho bàn này. Hãy chọn mức xu thấp hơn.');round++;tablePlays=[];playSerial=0;window.PawScene?.resetTable();window.PawScene?.highlight(null);window.PawScene?.setPickableSeats(null);window.PawScene?.setOnTarget(seat=>{if(!running)return;targetSeat=seat;window.PawScene?.highlight(seat);if(window.PawGodCards?.targetTap(seat))return;render()});window.PawScene?.setOnSelect(id=>{if(!running||!hands[0]?.includes(id))return;selected=selected.includes(id)?selected.filter(c=>c!==id):[...selected,id];window.PawAudio?.sfx('select');render()});window.PawUI?.closeMenu();window.PawAudio?.sfx('shuffle');let deck=Array.from({length:52},(_,i)=>i);for(let i=51;i>0;i--){let x=new Uint32Array(1);crypto.getRandomValues(x);let j=x[0]%(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}hands=[0,1,2,3].map(i=>deck.slice(i*13,i*13+13).sort((a,b)=>a-b));turn=starter ?? hands.findIndex(h=>h.includes(0));last=turn;top=null;passes=0;passed.clear();selected=[];running=true;firstMove=starter===null;used.clear();evidence=[false,false,false,false];logs=[];faces[0]=avatars[avatar];$('#target').innerHTML='<option value="1">Mèo Mưu Mẹo</option><option value="2">Heo Hóng Hớt</option><option value="3">Cún Cà Khịa</option>';$('#target').value=targetSeat;$('#lobby').hidden=true;$('#game').hidden=false;$('#end').close();refreshGodButton();window.PawOnlineAuth?.ensure?.().then(()=>window.PawOnlineAuth.request('inventory')).then(inv=>{if(running&&Array.isArray(inv.equippedSkills)){equippedGod=[...inv.equippedSkills];refreshGodButton()}}).catch(()=>{});$('#stakeLabel').textContent=bet+' xu / ván • Tiến lên miền Nam • 3 bot';log(firstMove ? 'Người giữ 3♠ mở ván.' : names[turn]+' thắng ván trước và mở ván này.');render();initScene();if(starter===null){const white=hands.map(h=>window.TLMN.instant(h));const winner=white.findIndex(Boolean);if(winner>=0){log('Tới trắng: '+white[winner]);finish(winner);return;}}schedule();}
function schedule(){if(turn===0||!running)return;const id=round,actor=turn;setTimeout(()=>{if(id!==round||!running||turn!==actor)return;const options=window.TLMN.choices(hands[turn],top,firstMove);move(options[0]?.cards??null)},1100)}
function move(cards){if(!running)return;const combo=cards===null?null:window.TLMN.classify(cards);const priorTop=top?{...top}:null;if(cards!==null&&(!combo||cards.some(c=>!hands[turn].includes(c))))return toast('Bộ bài không hợp lệ.');if(firstMove&&(!cards||!cards.includes(0)))return toast('Lượt mở đầu phải chứa 3♠.');if(cards===null&&!top)return toast('Bạn mở vòng, hãy đánh một bộ bài.');if(combo&&!window.TLMN.beats(combo,top))return toast('Cần bộ cùng loại, cùng số lá và lớn hơn, hoặc bộ chặt hợp lệ.');
const actor=turn;if(!combo){passed.add(actor);log(names[actor]+' bỏ vòng.');window.PawAudio?.sfx('pass')}else{firstMove=false;tablePlays.length>=3&&(tablePlays=[]);const effectType=window.PawEffects?.classify(combo,priorTop)||null;const event={id:++playSerial,actor,cards:[...cards],comboType:combo.type,effectType};tablePlays.push(event);window.PawAudio?.sfx('play');window.PawEffects?.play(event);hands[actor]=hands[actor].filter(c=>!cards.includes(c));top=combo;last=actor;log(names[actor]+' đánh '+window.TLMN.names[combo.type]+': '+cards.map(label).join(' '));if(!hands[actor].length){finish(actor);return;}}
if(actor===0)botGod.personalTurns++;
let next=(actor+1)%4;
for(let hop=0;hop<12;hop++){
 if(next===last){passed.clear();top=null;log(names[last]+' mở vòng mới.');}
 if(passed.has(next)&&next!==last){next=(next+1)%4;continue;}
 if((botGod.skipTurns[next]||0)>0){
  botGod.skipTurns[next]--;
  if(top)passed.add(next);
  log('🥊 '+names[next]+' bị Đấm bốc, BUỘC BỎ LƯỢT!');
  window.PawAudio?.sfx('pass');window.PawScene?.act('react',next);
  if(next===0)botGod.personalTurns++;
  next=(next+1)%4;continue;
 }
 break;
}
turn=next;selected=[];render();schedule();}
function finish(winner){if(!running)return;window.PawScene?.highlight(null);previousWinner=winner;running=false;refreshGodButton();if(winner===0)window.PawEffects?.play({effectType:'victory'});wallet+=winner===0?bet*3:-bet;coins();render();$('#result').textContent=winner===0?'🏆 Bạn thắng rồi!':faces[winner]+' '+names[winner]+' thắng!';$('#reward').textContent=(winner===0?'+ '+bet*3:'− '+bet)+' xu ảo.';$('#end').showModal()}
function home(){window.PawScene?.highlight(null);window.PawScene?.setOnTarget(null);window.PawGodCards?.close?.();window.PawEffects?.reset();if(running){wallet-=bet;coins();toast('Rời ván đang chơi: trừ '+bet+' xu.')}running=false;round++;$('#end').close();$('#game').hidden=true;$('#lobby').hidden=false;}
$('#avatars').replaceChildren(...avatars.map((a,i)=>{let b=document.createElement('button');b.textContent=a;b.setAttribute('aria-label',['Mèo','Chó','Heo','Bò'][i]);b.classList.toggle('active',i===avatar);b.onclick=()=>{avatar=i;$('#avatars').querySelectorAll('button').forEach((x,j)=>x.classList.toggle('active',j===i));$('.bigcat').textContent=a};return b}));
$('#quick').onclick=()=>{bet=100;$('#roomTitle').textContent='Bàn tấu hài · Chơi với bot';start()};$('#create').onclick=()=>$('#roomDialog').showModal();$('#cancel').onclick=()=>$('#roomDialog').close();$('#roomForm').onsubmit=e=>{e.preventDefault();bet=Number($('#stake').value);if(!Number.isInteger(bet)||bet<10||bet>3000)return;if(wallet<bet)return toast('Không đủ xu cho mức cược này.');if($('#password').value)return toast('Bản bot chưa hỗ trợ khóa phòng. Hãy để trống mật khẩu.');$('#roomTitle').textContent=$('#roomName').value.trim()||'Bàn vui vẻ';$('#roomDialog').close();start()};$('#play').onclick=()=>{if(!running||!selected.length)return;const combo=window.TLMN.classify(selected);if(turn!==0){if(combo?.type!=='pairs4'||!top||last===0||!window.TLMN.beats(combo,top))return;round++;turn=0;passed.delete(0);}move([...selected])};$('#pass').onclick=()=>{if(turn===0)move(null)};$('#sort').onclick=()=>{hands[0].sort((a,b)=>a-b);render()};$('#leave').onclick=home;$('#home').onclick=home;$('#again').onclick=()=>{if(!running)start(previousWinner)};
$('#end').addEventListener('cancel',event=>event.preventDefault());$('#invite').onclick=()=>toast('Chưa có máy chủ multiplayer: bản này chỉ chơi với bot, chưa mời vào cùng phòng được.');
coins();
let sceneReady=false;
async function initScene(){if(sceneReady)return;sceneReady=true;try{await window.PawScene.init($('#scene'));window.PawScene.sync(hands[0]);window.PawScene.setTable(tablePlays,false);}catch(e){sceneReady=false;toast('Không tải được cảnh 3D. Bài và nút vẫn dùng được.');console.error(e)}}

$('#hint').onclick=()=>{if(!running||turn!==0)return;selected=window.TLMN.choices(hands[0],top,firstMove)[0]?.cards??[];render();if(!selected.length)toast('Không có bộ chặn được. Hãy bỏ lượt.');};
window.localTargetChange=()=>{targetSeat=Number($('#target').value);render()};$('#target').onchange=window.localTargetChange;
$('#clear').onclick=()=>{selected=[];render()};
})();