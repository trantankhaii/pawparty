const vm=require('node:vm'),fs=require('node:fs'),{randomInt}=require('node:crypto');
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(__dirname+'/rules.js','utf8'),sandbox);const R=sandbox.window.TLMN;
const fail=message=>{throw new Error(message)};
const Skills=require('./skills.cjs');
function deal(starter = -1){const deck=Array.from({length:52},(_,i)=>i);for(let i=51;i;i--){const j=randomInt(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}const hands=Array.from({length:4},(_,i)=>deck.slice(i*13,i*13+13).sort((a,b)=>a-b));const turn=starter<0 ? hands.findIndex(h=>h.includes(0)) : starter;return {hands,turn,last:turn,top:null,first:starter<0,passed:[],used:[[],[],[],[]],evidence:[null,null,null,null],discard:[],events:[],tableHistory:[],winner:null};}
function event(g,e){g.events.push({...e,id:(g.events.at(-1)?.id||0)+1});g.events=g.events.slice(-30)}
function specialEffect(combo,previous){if(!combo)return null;const heo=previous&&previous.rank===12;const chopping=heo||previous?.type==='quad'||previous?.type==='pairs3';if(combo.type==='pairs4'&&chopping)return previous?.type==='quad'?'cut_quad':'cut_pig';if(combo.type==='quad'&&chopping)return previous?.type==='quad'?'cut_quad':heo?'cut_pig':'cut_combo';if(combo.type==='pairs3'&&heo)return 'cut_pig';if(combo.type==='quad')return 'four_kind';if(combo.type==='pairs4')return 'four_pairs';if(combo.type==='pairs3')return 'three_pairs';if(combo.type==='straight'&&combo.n>=7)return 'long_straight';if(combo.cards.includes(51))return 'heart_pig';return null;}
function forceSkip(g,actor){
 const state=Skills.init(g);
 if((state.skipTurns[actor]||0)<=0)return false;
 state.skipTurns[actor]--;
 state.turns[actor]++;
 if(g.top&&!g.passed.includes(actor))g.passed.push(actor);
 event(g,{kind:'forced_pass',actor,skillId:'boxing',effectType:'boxing'});
 return true;
}
function nextPlayer(g,actor){
 let next=(actor+1)%4;
 // Resolve stun and previously-passed players without creating an illegal zero-card hand.
 for(let hops=0;hops<12;hops++){
   if(next===g.last){g.passed=[];g.top=null;}
   if(g.passed.includes(next)&&next!==g.last){next=(next+1)%4;continue;}
   if(forceSkip(g,next)){next=(next+1)%4;continue;}
   g.turn=next;return;
 }
 g.turn=next;
}
function play(g,actor,cards){
 if(g.winner!==null)fail('Ván đã kết thúc');
 const p=cards===null?null:R.classify(cards);
 const priorTop=g.top?{...g.top}:null;
 if(cards!==null&&(!p||cards.some(c=>!g.hands[actor].includes(c))))fail('Bộ bài không hợp lệ');
 if(actor!==g.turn&&!(p?.type==='pairs4'&&g.top&&g.last!==actor&&R.beats(p,g.top)))fail('Chưa đến lượt bạn');
 if(g.first&&(!cards||!cards.includes(0)))fail('Bộ mở đầu phải chứa 3♠');
 if(!p&&!g.top)fail('Phải đánh bài để mở vòng');
 if(p&&!R.beats(p,g.top))fail('Bộ bài không chặn được');
 if(!p){if(!g.passed.includes(actor))g.passed.push(actor);}
 else{
   g.passed=g.passed.filter(i=>i!==actor);g.first=false;
   g.hands[actor]=g.hands[actor].filter(c=>!cards.includes(c));g.discard.push(...cards);
   g.top=JSON.parse(JSON.stringify(p));g.last=actor;
   g.tableHistory??=[];
   if(g.tableHistory.length>=3)g.tableHistory=[];
   g.tableHistory.push({id:(g.events.at(-1)?.id||0)+1,actor,cards:[...cards],comboType:p.type,effectType:specialEffect(p,priorTop)});
   if(!g.hands[actor].length)g.winner=actor;
 }
 if(g.skillState)g.skillState.turns[actor]++;
 event(g,{kind:p?'play':'pass',actor,...(p?{cards:[...cards],comboType:p.type,effectType:specialEffect(p,priorTop)}:{})});
 if(g.winner!==null)return;
 nextPlayer(g,actor);
}
function view(room,uid){const seat=room.players.findIndex(p=>p.id===uid);if(seat<0)fail('Bạn không ở phòng này');const g=room.game;return {id:room._id,name:room.name,bet:room.bet,status:room.status,revision:room.revision,round:room.round||0,canReady:room.status==='finished'&&!!room.rematch,ready:!!room.players[seat].ready,seat,mode:room.mode||'legacy',players:room.players.map(p=>({name:p.name,avatar:p.avatar||null,guestId:String(p.id).slice(0,6),skinId:p.skinId||'gamer_hoodie'})),game:g?{turn:g.turn,last:g.last,top:g.top,first:g.first,winner:g.winner,counts:g.hands.map(h=>h.length),hand:g.hands[seat],equippedSkills:room.players[seat].skillIds||[],used:g.used[seat],skillState:Skills.publicState(g,seat),skipTurns:Skills.init(g).skipTurns.slice(),tableHistory:g.tableHistory||[],events:g.events}:null};}
module.exports={R,deal,play,view,specialEffect,Skills};
