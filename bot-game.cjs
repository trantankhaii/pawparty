
'use strict';
const G=require('./game.cjs');
const {randomBytes}=require('node:crypto');
function createBotGames({users,shop,transaction}){
 return (route,user,body)=>transaction(async session=>{
  const u=await users.findOne({_id:user._id},{session});
  if(!u)throw Error('Phiên không hợp lệ.');
  let room=u.botRoom, delta=0, changed=false, privateResult=null;
  if(route==='start'){
   if(room?.status!=='playing'&&(!body.requestId||room?.requestId!==body.requestId)){
    if(body.previous&&room?._id!==body.previous)throw Error('Ván đã thay đổi.');
    const bet=Number(body.bet);
    if(!Number.isInteger(bet)||bet<10||bet>3000)throw Error('Mức cược từ 10 đến 3.000 xu.');
    if(u.coins<bet)throw Error('Không đủ xu cho bàn này.');
    const inventory=await shop.ensure(u._id,session);
    const opener=body.previous?room.game.winner:-1;
    room={_id:randomBytes(9).toString('hex'),requestId:typeof body.requestId==='string'?body.requestId.slice(0,80):null,name:String(body.name||'Bàn bot').slice(0,35),bet,status:'playing',revision:0,mode:'skill',
     players:[{id:u._id,name:'Bạn',skinId:inventory.equippedSkin,skillIds:inventory.equippedSkills},...[
      ['Mèo Mưu Mẹo','shadow_agent'],['Heo Hóng Hớt','bear_pajamas'],['Cún Cà Khịa','hacker_neon']
     ].map(([name,skinId],i)=>({id:'bot'+i,name,skinId}))],game:G.deal(opener)};
    G.Skills.init(room.game);
    if(opener<0){
     const winner=room.game.hands.findIndex(hand=>G.R.instant(hand));
     if(winner>=0)room.game.winner=winner;
    }
    delta=-bet;changed=true;
   }
  }else{
   if(!room||room._id!==body.id)throw Error('Ván bot đã thay đổi.');
   const g=room.game;
   if(route==='state')return {...G.view(room,u._id),coins:u.coins};
   if(route==='leave'){
    await users.updateOne({_id:u._id},{$unset:{botRoom:''}},{session});
    return {left:true,coins:u.coins};
   }
   if(room.status!=='playing'||room.revision!==body.revision)throw Error('Ván vừa thay đổi, hãy tải lại trạng thái.');
   if(route==='play'){
    if(body.cards!==null&&!Array.isArray(body.cards))throw Error('Bộ bài không hợp lệ.');
    G.play(g,0,body.cards);
   }else if(route==='tick'){
    if(g.turn===0||Date.now()<room.botAt)return {...G.view(room,u._id),coins:u.coins};
    const options=G.R.choices(g.hands[g.turn],g.top,g.first);
    G.play(g,g.turn,options[0]?.cards??null);
   }else if(route==='skill'){
    privateResult=G.Skills.apply(g,0,body.skillId,body,room.players[0].skillIds).privateResult;
   }else throw Error('Thao tác không hợp lệ.');
   changed=true;
  }
  if(changed){
   if(room.game.winner!==null){
    room.status='finished';
    if(room.game.winner===0)delta+=room.bet*4;
   }else room.botAt=Date.now()+800;
   room.revision++;
   await users.updateOne({_id:u._id},{$set:{botRoom:room},$inc:{coins:delta}},{session});
  }
  return {...G.view(room,u._id),privateResult,coins:u.coins+delta};
 });
}
module.exports={createBotGames};

