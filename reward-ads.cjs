
'use strict';
const REWARD=1000;
// AdSense's browser callbacks are controlled by the player and cannot prove to
// this server that an ad was watched. Keep coin rewards disabled until a
// provider-backed, server-verifiable completion flow is implemented.
const config=()=>({enabled:false,client:''});
function createRewards({users,transaction}){
 return (route,user,body)=>transaction(async session=>{
  void users; void user; void body;
  if(route==='begin'||route==='claim')throw Error('Thưởng quảng cáo đang tạm khóa để bảo vệ số dư xu.');
  throw Error('Thao tác không hợp lệ.');
 });
}
module.exports={config,createRewards,REWARD};



