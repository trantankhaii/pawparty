
'use strict';
const {randomInt,randomBytes,scryptSync,timingSafeEqual}=require('node:crypto');
const modes={
 dice:['Tài','Xỉu'], race:['Ngựa 1','Ngựa 2','Ngựa 3','Ngựa 4','Ngựa 5','Ngựa 6'],
 baccarat:['Player','Banker','Hòa'], blackjack:['Xì dách'], poker:['Texas Hold’em']
};
const raceWeights=[25,22,18,15,12,8];
const racePays=[4,4,5,6,8,12];
function deck(copies=1){
 const cards=Array.from({length:52*copies},(_,i)=>i%52);
 for(let i=cards.length-1;i>0;i--){const j=randomInt(i+1);[cards[i],cards[j]]=[cards[j],cards[i]]}
 return cards;
}
const rank=c=>Math.floor(c/4)+2;
const bjPoint=c=>rank(c)===14?11:Math.min(rank(c),10);
function blackjack(cards){
 let value=cards.reduce((sum,c)=>sum+bjPoint(c),0);
 let aces=cards.filter(c=>rank(c)===14).length;
 while(value>21&&aces-->0)value-=10;
 const natural=cards.length===2&&value===21;
 const pairAces=cards.length===2&&cards.every(c=>rank(c)===14);
 const five=cards.length===5&&value<=21;
 return {value,score:value>21?0:pairAces?24:natural?23:five?22:value};
}
const bcPoint=c=>rank(c)===14?1:rank(c)>=10?0:rank(c);
const bcSum=cards=>cards.reduce((sum,c)=>sum+bcPoint(c),0)%10;
function baccarat(cards){
 const player=[cards.pop()],banker=[cards.pop()];
 player.push(cards.pop());banker.push(cards.pop());
 if(Math.max(bcSum(player),bcSum(banker))<8){
  const b=bcSum(banker);
  if(bcSum(player)<=5){
   const c=cards.pop(),p=bcPoint(c);player.push(c);
   if(b<=2||(b===3&&p!==8)||(b===4&&p>=2&&p<=7)||(b===5&&p>=4&&p<=7)||(b===6&&p>=6&&p<=7))banker.push(cards.pop());
  }else if(b<=5)banker.push(cards.pop());
 }
 const a=bcSum(player),b=bcSum(banker);
 return {player,banker,winner:a===b?2:a>b?0:1};
}
function score5(cards){
 const ranks=cards.map(rank).sort((a,b)=>b-a),unique=[...new Set(ranks)];
 const groups=unique.map(r=>[ranks.filter(x=>x===r).length,r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
 const straight=unique.length===5?(unique[0]-unique[4]===4?unique[0]:unique.join(',')==='14,5,4,3,2'?5:0):0;
 const flush=cards.every(c=>c%4===cards[0]%4);
 const keys=groups.map(g=>g[1]);
 const parts=straight&&flush?[8,straight]:groups[0][0]===4?[7,...keys]:
  groups[0][0]===3&&groups[1][0]===2?[6,...keys]:flush?[5,...ranks]:straight?[4,straight]:
  groups[0][0]===3?[3,...keys]:groups[0][0]===2&&groups[1][0]===2?[2,...keys]:
  groups[0][0]===2?[1,...keys]:[0,...ranks];
 return [...parts,...Array(6-parts.length).fill(0)].reduce((n,x)=>n*15+x,0);
}
function pokerScore(cards){
 let best=0;
 for(let a=0;a<cards.length-1;a++)for(let b=a+1;b<cards.length;b++){
  best=Math.max(best,score5(cards.filter((_,i)=>i!==a&&i!==b)));
 }
 return best;
}
const fail=message=>{throw Error(message)};
const digest=(password,salt)=>scryptSync(password,salt,32);
function matchesPassword(room,password){
 return !room.passwordHash||timingSafeEqual(Buffer.from(room.passwordHash,'hex'),digest(String(password||'').slice(0,64),room.salt));
}
function isMode(mode){return typeof mode==='string'&&Object.hasOwn(modes,mode)}
function makeRoom(mode,bet){
 return {_id:randomBytes(6).toString('hex'),mode,bet,players:[],phase:'open',round:1,revision:0,createdAt:new Date()};
}
const bettors=room=>room.players.filter(p=>Number.isInteger(p.pick));
const actors=room=>room.bot?[...bettors(room),room.bot]:bettors(room);
function finish(room){
 room.phase='result';room.deadline=null;room.turn=null;
}
function start(room){
 const players=bettors(room);
 if(!players.length)fail('Cần ít nhất một người đặt cược.');
 room.phase='play';room.cards=deck(room.mode==='baccarat'?6:1);
 if(room.mode==='dice'){
  room.phase='shake';
  room.shakeEndsAt=Date.now()+2800;
 }else if(room.mode==='race'){
  const candidates=raceWeights.map((weight,index)=>({weight,index}));
  const order=[];
  while(candidates.length){
   let draw=randomInt(candidates.reduce((sum,horse)=>sum+horse.weight,0));
   const i=candidates.findIndex(horse=>(draw-=horse.weight)<0);
   order.push(candidates.splice(i,1)[0].index);
  }
  const times=[];
  let finishTime=32000;
  for(const horse of order){finishTime+=randomInt(450,1001);times[horse]=finishTime}
  room.phase='racing';
  room.race={starts:Date.now()+2300,times,order};
  room.deadline=room.race.starts+finishTime+2400;
 }else if(room.mode==='baccarat'){
  room.result=baccarat(room.cards);
  const w=room.result.winner;
  for(const p of players)p.payout=p.pick===w?Math.floor(room.bet*[2,1.95,9][w]):w===2?room.bet:0;
  finish(room);
 }else if(room.mode==='blackjack'){
  room.dealer=[room.cards.pop(),room.cards.pop()];
  for(const p of players){
   p.cards=[room.cards.pop(),room.cards.pop()];
   p.done=blackjack(p.cards).score>=23;
  }
  room.deadline=Date.now()+45000;
  if(players.every(p=>p.done))finishBlackjack(room);
 }else{
  if(players.length===1)room.bot={id:'bot',name:'Bot đối thủ',pick:0};
  for(const p of actors(room)){
   p.cards=[room.cards.pop(),room.cards.pop()];
   p.contribution=room.bet;
   p.streetBet=0;p.folded=false;p.acted=false;
  }
  room.board=[];room.street=0;room.price=0;
  room.turn=actors(room)[0].id;
  room.deadline=Date.now()+30000;
 }
}
function revealDice(room){
 const dice=Array.from({length:3},()=>randomInt(1,7));
 const sum=dice.reduce((a,b)=>a+b,0);
 const winner=dice.every(n=>n===dice[0])?-1:sum>=11?0:1;
 room.result={dice,winner,revealedAt:Date.now()};
 for(const p of bettors(room))p.payout=p.pick===winner?room.bet*2:0;
 finish(room);
}
function finishBlackjack(room){
 while(blackjack(room.dealer).value<17&&blackjack(room.dealer).score<23&&room.dealer.length<5)room.dealer.push(room.cards.pop());
 const dealer=blackjack(room.dealer).score;
 for(const p of bettors(room)){
  const score=blackjack(p.cards).score;
  p.payout=!score?0:score===dealer?room.bet:score>dealer?Math.floor(room.bet*(score>=23?2.5:2)):0;
 }
 room.result={dealer:room.dealer};
 finish(room);
}
function finishPoker(room){
 const all=actors(room), live=all.filter(p=>!p.folded);
 const pot=all.reduce((total,p)=>total+p.contribution,0);
 const scores=live.map(p=>live.length===1?1:pokerScore([...p.cards,...room.board]));
 const winners=live.filter((_,i)=>scores[i]===Math.max(...scores));
 for(const p of all)p.payout=room.bet*5-p.contribution;
 winners.forEach((p,i)=>p.payout+=Math.floor(pot/winners.length)+(i<pot%winners.length?1:0));
 room.result={winners:winners.map(p=>p.name),pot,showdown:live.length>1};
 finish(room);
}
function pokerAct(room,id,action){
 if(room.turn!==id)fail('Chưa tới lượt.');
 const all=actors(room),p=all.find(member=>member.id===id);
 if(!['check','bet','call','fold'].includes(action))fail('Hành động không hợp lệ.');
 if(action==='check'&&p.streetBet<room.price)fail('Hãy theo cược hoặc bỏ bài.');
 if(action==='bet'&&room.price)fail('Mỗi vòng chỉ có một mức cược.');
 if(action==='call'&&p.streetBet>=room.price)fail('Hiện không có cược cần theo.');
 if(action==='bet'){
  room.price=room.bet;
  for(const member of all)member.acted=false;
 }
 if(action==='bet'||action==='call'){
  p.contribution+=room.price-p.streetBet;p.streetBet=room.price;
 }
 if(action==='fold')p.folded=true;
 p.acted=true;
 const live=all.filter(member=>!member.folded);
 if(live.length===1){finishPoker(room);return}
 const index=all.indexOf(p);
 const ordered=[...all.slice(index+1),...all.slice(0,index+1)];
 const next=ordered.find(member=>!member.folded&&(!member.acted||member.streetBet<room.price));
 if(next)room.turn=next.id;
 else{
  if(room.street===3){finishPoker(room);return}
  room.street++;
  const count=room.street===1?3:1;
  for(let i=0;i<count;i++)room.board.push(room.cards.pop());
  room.price=0;
  for(const member of live){member.streetBet=0;member.acted=false}
  room.turn=live[0].id;
 }
 room.deadline=Date.now()+30000;
}
function runBot(room){
 while(room.phase==='play'&&room.turn==='bot'){
  pokerAct(room,'bot',room.price?'call':randomInt(4)===0?'bet':'check');
 }
}
function act(room,id,action){
 const p=bettors(room).find(member=>member.id===id);
 if(room.phase!=='play'||!p)fail('Bạn chưa tham gia ván này.');
 if(room.mode==='poker'){pokerAct(room,id,action);runBot(room);return}
 if(room.mode!=='blackjack'||p.done||!['hit','stand'].includes(action))fail('Hành động không hợp lệ.');
 if(action==='hit')p.cards.push(room.cards.pop());
 p.done=action==='stand'||blackjack(p.cards).value>=21||p.cards.length>=5;
 if(bettors(room).every(member=>member.done))finishBlackjack(room);
}
function raceProgress(room,now){
 return room.race.times.map((time,lane)=>{
  const progress=Math.max(0,Math.min(1,(now-room.race.starts)/time));
  return Math.max(0,Math.min(1,progress+Math.sin(progress*Math.PI*2+lane)*Math.sin(progress*Math.PI)*.021));
 });
}
function raceView(room,now){
 const first=room.race.order[0],started=now>=room.race.starts;
 return {progress:raceProgress(room,now),sampledAt:now,startsAt:room.race.starts,
  startIn:Math.max(0,room.race.starts-now),firstFinished:started&&now>=room.race.starts+room.race.times[first]?first:null};
}
function tick(room){
 if(room.phase==='racing'){
  if(room.deadline>Date.now())return false;
  const {order}=room.race,winner=order[0];
  room.result={winner,order};
  for(const p of bettors(room))p.payout=p.pick===winner?room.bet*racePays[winner]:0;
  finish(room);return true;
 }
 if(room.phase!=='play'||room.deadline>Date.now())return false;
 if(room.mode==='poker'){
  const p=actors(room).find(member=>member.id===room.turn);
  pokerAct(room,p.id,p.streetBet<room.price?'fold':'check');
  runBot(room);
 }else finishBlackjack(room);
 return true;
}
function view(room,id){
 const own=room.players.find(p=>p.id===id);
 if(!own)fail('Bạn chưa vào bàn.');
 const result=room.phase==='result';
 return {id:room._id,name:room.name,mode:room.mode,bet:room.bet,choices:modes[room.mode],racePays:room.mode==='race'?racePays:undefined,
  revision:room.revision,round:room.round,phase:room.phase,deadline:room.deadline,
  race:room.phase==='racing'?raceView(room,Date.now()):undefined,shakeRemaining:room.phase==='shake'?Math.max(0,room.shakeEndsAt-Date.now()):undefined,host:room.players[0]===own,
  hasBets:bettors(room).length>0,pick:own.pick,payout:result?own.payout:undefined,done:own.done,
  cards:own.cards,board:room.board,dealer:room.dealer?(result?room.dealer:[room.dealer[0]]):undefined,
  yourTurn:room.turn===id,turnName:actors(room).find(p=>p.id===room.turn)?.name,
  due:Math.max(0,(room.price||0)-(own.streetBet||0)),price:room.price||0,
  players:(room.bot?[...room.players,room.bot]:room.players).map(p=>({name:p.name,bot:p===room.bot,bet:!Number.isInteger(p.pick)?null:modes[room.mode][p.pick],done:p.done,folded:p.folded,contribution:p.contribution,
    cards:result&&room.result?.showdown&&!p.folded?p.cards:undefined})),result:room.result};
}
function createService({rooms,users,transaction}){
 async function credit(room,session){
  if(room.phase!=='result'||room.paid)return;
  for(const p of bettors(room))if(p.payout)await users.updateOne({_id:p.id},{$inc:{coins:p.payout}},{session});
  room.paid=true;
 }
 return (route,user,body)=>transaction(async session=>{
  const id=user._id;
  let room=await rooms.findOne({_id:String(body.id||'')},{session});
  if(route==='create'){
   if(!isMode(body.mode)||!Number.isInteger(body.bet)||body.bet<10||body.bet>3000)fail('Chọn chế độ và mức cược 10–3000 xu.');
   room=makeRoom(body.mode,body.bet);
   room.name=String(body.name||'').trim().slice(0,35)||modes[body.mode][0];
   room.visibility=body.visibility==='public'?'public':'unlisted';
   const password=String(body.password||'');
   if(password.length>64)fail('Mật khẩu quá dài.');
   if(password){
    room.salt=randomBytes(16).toString('hex');
    room.passwordHash=digest(password,room.salt).toString('hex');
   }
   room.locked=!!password;
   room.players.push({id,name:user.name});
   await rooms.insertOne(room,{session});return view(room,id);
  }
  if(!room)fail('Không tìm thấy bàn.');
  let p=room.players.find(member=>member.id===id);
  let changed=tick(room);
  if(changed)await credit(room,session);
  if(route==='join'){
   if(!p){
    if(!matchesPassword(room,body.password))fail('Sai mật khẩu');
    if(room.players.length>=5)fail('Bàn đã đủ 5 người.');
    p={id,name:user.name};room.players.push(p);changed=true;
   }
  }else{
   if(!p)fail('Bạn chưa vào bàn.');
   if(route==='leave'){
    if(['play','shake','racing'].includes(room.phase)&&Number.isInteger(p.pick))fail('Hãy đợi ván hiện tại kết thúc.');
    if(room.phase==='open'&&Number.isInteger(p.pick))await users.updateOne({_id:id},{$inc:{coins:room.bet*(room.mode==='poker'?5:1)}},{session});
    room.players=room.players.filter(member=>member.id!==id);
    if(room.players.length){
     room.revision++;await rooms.replaceOne({_id:room._id},room,{session});
    }else await rooms.deleteOne({_id:room._id},{session});
    return {left:true};
   }
   if(route==='bet'){
    if(room.phase!=='open'||room.round!==body.round)fail('Bàn đã chốt cược.');
    if(!Number.isInteger(body.pick)||!modes[room.mode][body.pick])fail('Cửa cược không hợp lệ.');
    if(['dice','race'].includes(room.mode)&&Number.isInteger(p.pick)){
     if(p.pick!==body.pick)fail('Cửa cược đã khóa cho ván này.');
     return view(room,id);
    }
    if(!Number.isInteger(p.pick)){
     const amount=room.bet*(room.mode==='poker'?5:1);
     const debit=await users.updateOne({_id:id,coins:{$gte:amount}},{$inc:{coins:-amount}},{session});
     if(!debit.matchedCount)fail('Không đủ xu.');
    }
    p.pick=body.pick;changed=true;
    if(room.mode==='dice'&&room.players.every(member=>Number.isInteger(member.pick)))start(room);
   }else if(route==='start'||route==='next'){
    if(p!==room.players[0])fail('Chỉ chủ bàn có thể bắt đầu.');
    if(body.round!==room.round)fail('Ván đã thay đổi.');
    if(route==='start'){
     if(room.phase!=='open')fail('Ván đã bắt đầu.');
     start(room);runBot(room);await credit(room,session);
    }else{
     if(room.phase!=='result')fail('Ván chưa kết thúc.');
     const next=makeRoom(room.mode,room.bet);
     room={...next,_id:room._id,createdAt:room.createdAt,name:room.name,visibility:room.visibility,locked:room.locked,salt:room.salt,passwordHash:room.passwordHash,round:room.round+1,revision:room.revision,
      players:room.players.map(({id,name})=>({id,name}))};
    }
    changed=true;
   }else if(route==='reveal'){
    if(room.mode!=='dice'||room.round!==body.round||!Number.isInteger(p.pick))fail('Bạn chưa đặt cược ván này.');
    if(room.phase==='result')return view(room,id);
    if(room.phase!=='shake'||Date.now()<room.shakeEndsAt)fail('Chờ nhà cái lắc xong.');
    revealDice(room);await credit(room,session);changed=true;
   }else if(route==='act'){
    if(body.round!==room.round||body.revision!==room.revision||changed)fail('Bàn vừa thay đổi, hãy thử lại.');
    act(room,id,body.action);await credit(room,session);changed=true;
   }else if(route!=='state')fail('Yêu cầu không hợp lệ.');
  }
  if(changed){room.revision++;await rooms.replaceOne({_id:room._id},room,{session})}
  return view(room,id);
 });
}
module.exports={createService,isMode,blackjack,baccarat,pokerScore};

