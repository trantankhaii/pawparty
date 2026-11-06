'use strict';
const {randomInt}=require('node:crypto');
const {skillById}=require('./shop-catalog.cjs');
const fail=(msg)=>{throw new Error(msg)};
function init(g){
 if(!g.skillState)g.skillState={used:[{},{},{},{}],lastUse:[{},{},{},{}],turns:[0,0,0,0],skipTurns:[0,0,0,0]};
 if(!Array.isArray(g.skillState.skipTurns))g.skillState.skipTurns=[0,0,0,0];
 return g.skillState;
}
function publicState(g,seat){
 const s=init(g);return {used:{...s.used[seat]},lastUse:{...s.lastUse[seat]},personalTurns:s.turns[seat],skipTurns:s.skipTurns[seat]||0};
}
function apply(g,actor,skillId,args,equippedSkills=[]){
 if(g.winner!==null)fail('Ván đã kết thúc');
 const skill=skillById.get(skillId);
 if(!skill)fail('Thần Bài không tồn tại');
 if(!Array.isArray(equippedSkills)||!equippedSkills.includes(skillId))fail('Thần Bài chưa trang bị');
 if(g.first)fail('Chờ đánh 3♠ mở đầu trước khi dùng Thần Bài');
 if(actor!==g.turn)fail('Chưa tới lượt bạn để dùng Thần Bài');
 const state=init(g),uses=state.used[actor][skillId]||0,last=state.lastUse[actor][skillId]??-Infinity;
 if(uses>=skill.maxUsesPerMatch)fail('Đã hết số lần dùng Thần Bài trong ván');
 if(state.turns[actor]-last<skill.cooldownTurns)fail('Thần Bài đang hồi chiêu');
 const own=g.hands[actor];
 const from=args?.fromCard;
 const target=args?.targetSeat;
 let privateResult=null;
 let targetSeat=null;
 const opponent=()=>{
   if(!Number.isInteger(target)||target<0||target>3||target===actor)fail('Chọn đối thủ hợp lệ');
   targetSeat=target;return g.hands[target];
 };
 if(skill.kind==='discard_self'){
   if(!Number.isInteger(from)||!own.includes(from))fail('Chọn lá muốn giấu trong tay bạn');
   if(own.length<2)fail('Không thể giấu lá cuối cùng');
   own.splice(own.indexOf(from),1);g.discard.push(from);
 }else if(skill.kind==='swap_random'){
   const other=opponent();
   if(!own.includes(from)||!Number.isInteger(from))fail('Chọn lá muốn đổi');
   if(!other.length)fail('Đối thủ không còn bài');
   const idx=randomInt(other.length),choice=other[idx];
   other[idx]=from;own[own.indexOf(from)]=choice;
   other.sort((a,b)=>a-b);own.sort((a,b)=>a-b);
   privateResult={receivedCard:choice};
 }else if(skill.kind==='peek_three'){
   const other=opponent(),draw=[...other];
   for(let i=draw.length-1;i>0;i--){const j=randomInt(i+1);[draw[i],draw[j]]=[draw[j],draw[i]]}
   privateResult={revealedCards:draw.slice(0,3),expiresInMs:4000};
 }else if(skillId==='boxing'){
   const other=opponent();
   if(!other.length)fail('Đối thủ đã hết bài');
   state.skipTurns[targetSeat]=Math.min(2,(state.skipTurns[targetSeat]||0)+1);
 }else if(skillId==='water_gun'){
   const other=opponent();
   if(other.length<2)fail('Không thể bắn mất lá cuối cùng của đối thủ');
   const index=randomInt(other.length),lostCard=other.splice(index,1)[0];
   g.discard.push(lostCard);
   privateResult={removedCard:lostCard};
 }else if(skill.kind==='visual'){
   opponent();
 }else if(skill.kind==='transform_swap'){
   if(!Number.isInteger(from)||!own.includes(from))fail('Chọn lá gốc trong tay bạn');
   const to=args?.toCard;
   if(!Number.isInteger(to)||to<0||to>51||to===from)fail('Lá muốn biến thành không hợp lệ');
   if(own.includes(to))fail('Lá này đã ở trong tay bạn');
   targetSeat=g.hands.findIndex((hand,i)=>i!==actor&&hand.includes(to));
   if(targetSeat<0)fail('Lá này đã được đánh ra hoặc không còn trong tay đối thủ');
   const other=g.hands[targetSeat];
   own[own.indexOf(from)]=to;
   other[other.indexOf(to)]=from;
   own.sort((a,b)=>a-b);other.sort((a,b)=>a-b);
   privateResult={transformedTo:to};
 }else fail('Kỹ năng chưa được hỗ trợ');
 state.used[actor][skillId]=uses+1;state.lastUse[actor][skillId]=state.turns[actor];
 const e={kind:'skill',actor,skillId,target:targetSeat,effectType:skillId, ...(skillId==='water_gun'?{removedCard:privateResult.removedCard}:{})};
 // Do not disclose target cards or hidden opponent hands in public events.
 g.events.push({...e,id:(g.events.at(-1)?.id||0)+1});
 g.events=g.events.slice(-30);
 return {privateResult,event:e,skillState:publicState(g,actor)};
}
module.exports={init,publicState,apply};
