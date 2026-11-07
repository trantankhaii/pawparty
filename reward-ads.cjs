
'use strict';
const {randomBytes}=require('node:crypto');
const REWARD=1000, DAILY_LIMIT=3, MIN_WAIT=5000, MAX_WAIT=240000;
const config=()=>{
 const client=process.env.ADSENSE_CLIENT||'';
 return {enabled:process.env.ADSENSE_REWARDED_ENABLED==='true'&&/^ca-pub-\d{16}$/.test(client),client};
};
function createRewards({users,transaction}){
 return (route,user,body)=>transaction(async session=>{
  if(!config().enabled)throw Error('Quảng cáo thưởng chưa được bật.');
  const u=await users.findOne({_id:user._id},{session});
  if(!u)throw Error('Phiên không hợp lệ.');
  const now=Date.now(),day=new Date(now).toISOString().slice(0,10);
  const record=u.adRewards?.day===day?u.adRewards:{day,count:0};
  if(route==='begin'){
   if(record.count>=DAILY_LIMIT)throw Error('Bạn đã nhận đủ lượt thưởng hôm nay.');
   record.ticket=randomBytes(18).toString('hex');record.issuedAt=now;
   await users.updateOne({_id:u._id},{$set:{adRewards:record}},{session});
   return {ticket:record.ticket};
  }
  if(route!=='claim')throw Error('Thao tác không hợp lệ.');
  if(record.lastClaim===body.ticket&&typeof body.ticket==='string')return {coins:u.coins,reward:REWARD};
  if(typeof body.ticket!=='string'||record.ticket!==body.ticket||now-record.issuedAt<MIN_WAIT||now-record.issuedAt>MAX_WAIT||record.count>=DAILY_LIMIT){
   throw Error('Lượt quảng cáo đã hết hạn hoặc chưa hoàn thành.');
  }
  await users.updateOne({_id:u._id},{$inc:{coins:REWARD},$set:{adRewards:{day,count:record.count+1,lastClaim:body.ticket}}},{session});
  return {coins:u.coins+REWARD,reward:REWARD};
 });
}
module.exports={config,createRewards,REWARD};

