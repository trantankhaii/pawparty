'use strict';
const C=require('./shop-catalog.cjs');
class ShopError extends Error{
 constructor(code,message,status=400){super(message);this.code=code;this.status=status}
}
const starter=(id)=>({_id:id,ownedSkills:['hide_card'],equippedSkills:['hide_card'],unlockedSkillSlots:1,ownedSkins:['gamer_hoodie'],equippedSkin:'gamer_hoodie',version:1,updatedAt:new Date()});
const validKey=s=>typeof s==='string'&&/^[\w-]{8,100}$/.test(s);
const clean=i=>({ownedSkills:i.ownedSkills||[],equippedSkills:i.equippedSkills||[],unlockedSkillSlots:i.unlockedSkillSlots||1,ownedSkins:i.ownedSkins||[],equippedSkin:i.equippedSkin||'gamer_hoodie',version:i.version||1});
function createShopService(db){
 const inventories=db.collection('inventories'),transactions=db.collection('shopTransactions'),users=db.collection('users'),rooms=db.collection('rooms');
 async function ensure(id,session){
   await inventories.updateOne({_id:id},{$setOnInsert:starter(id)},{upsert:true,...(session?{session}:{})});
   return inventories.findOne({_id:id},session?{session}:{});
 }
 async function inventory(id){return clean(await ensure(id))}
 async function catalog(id){
   const inv=await inventory(id);
   return {...C.publicCatalog(),skills:C.SKILLS.map(x=>({...x,owned:inv.ownedSkills.includes(x.id),equipped:inv.equippedSkills.includes(x.id)})),skins:C.SKINS.map(x=>({...x,owned:inv.ownedSkins.includes(x.id),equipped:inv.equippedSkin===x.id})),inventory:inv};
 }
 async function transaction(fn){
   const session=db.client?.startSession?.()||db.s?.client?.startSession?.();
   if(!session)throw new Error('MongoDB session is required for purchases');
   try{return await session.withTransaction(()=>fn(session))}finally{await session.endSession()}
 }
 // Prefer injected client because db.client is not public MongoDB-driver API.
 let client=null;
 function setClient(mongoClient){client=mongoClient}
 async function inTransaction(fn){
   if(!client)throw new Error('Shop service not connected to MongoClient');
   const session=client.startSession();
   try{return await session.withTransaction(()=>fn(session))}finally{await session.endSession()}
 }
 async function checkEditable(id,session){
   const u=await users.findOne({_id:id},{session,projection:{active:1}});
   if(u?.active){const r=await rooms.findOne({_id:u.active},{session,projection:{status:1}});
     if(r?.status==='playing')throw new ShopError('IN_MATCH','Không thể đổi trang bị khi ván đang diễn ra',409);
   }
 }
 async function requestId(id,key,session,expectedType,expectedItem){
   if(!validKey(key))throw new ShopError('INVALID_REQUEST','Cần mã giao dịch 8–100 ký tự',400);
   const previous=await transactions.findOne({_id:id+':'+key},{session});
   if(previous&&(previous.type!==expectedType||previous.itemId!==expectedItem))throw new ShopError('STATE_CONFLICT','Mã giao dịch đã được dùng cho sản phẩm khác',409);
   return previous;
 }
 async function bill(id,key,amount,event,session){
   const user=await users.findOne({_id:id},{session,projection:{coins:1}});
   if(!user)throw new ShopError('UNAUTHORIZED','Tài khoản không tồn tại',401);
   const balanceBefore=user.coins;
   if(balanceBefore<amount)throw new ShopError('INSUFFICIENT_COINS','Bạn không đủ xu',409);
   const spent=await users.updateOne({_id:id,coins:{$gte:amount}},{$inc:{coins:-amount}},{session});
   if(spent.modifiedCount!==1&&amount>0)throw new ShopError('INSUFFICIENT_COINS','Bạn không đủ xu',409);
   const response={success:true,...event,price:amount,balance:balanceBefore-amount};
   await transactions.insertOne({_id:id+':'+key,userId:id,idempotencyKey:key,amount,currency:'coins',type:event.type||'purchase',itemId:event.itemId||null,createdAt:new Date(),response},{session});
   return response;
 }
 async function purchase(id,{type,itemId,idempotencyKey}){
   const item=C.findItem(type,itemId);
   if(!item||item.price<=0)throw new ShopError('INVALID_REQUEST','Vật phẩm không có trong cửa hàng',400);
   return inTransaction(async session=>{
     const old=await requestId(id,idempotencyKey,session,'buy_'+type,itemId);
     if(old)return old.response;
     const inv=await ensure(id,session);
     if((type==='skill'?inv.ownedSkills:inv.ownedSkins).includes(itemId))throw new ShopError('ALREADY_OWNED','Bạn đã sở hữu vật phẩm',409);
     const receipt=await bill(id,idempotencyKey,item.price,{type:'buy_'+type,itemId},session);
     const field=type==='skill'?'ownedSkills':'ownedSkins';
     const updated=await inventories.updateOne({_id:id,[field]:{$ne:itemId}},{$addToSet:{[field]:itemId},$inc:{version:1},$set:{updatedAt:new Date()}},{session});
     if(updated.modifiedCount!==1)throw new ShopError('STATE_CONFLICT','Kho đồ vừa thay đổi, vui lòng tải lại',409);
     return receipt;
   });
 }
 async function unlock(id,{targetSlots,idempotencyKey}){
   if(!Number.isInteger(targetSlots)||targetSlots<2||targetSlots>5)throw new ShopError('INVALID_REQUEST','Ô trang bị không hợp lệ');
   return inTransaction(async session=>{
     const old=await requestId(id,idempotencyKey,session,'unlock_slot','slot_'+targetSlots);if(old)return old.response;
     const inv=await ensure(id,session);
     if(targetSlots!==inv.unlockedSkillSlots+1)throw new ShopError('STATE_CONFLICT','Cần mở ô trang bị lần lượt',409);
     const price=C.SLOT_PRICES[targetSlots];
     const receipt=await bill(id,idempotencyKey,price,{type:'unlock_slot',itemId:'slot_'+targetSlots,unlockedSkillSlots:targetSlots},session);
     const result=await inventories.updateOne({_id:id,unlockedSkillSlots:targetSlots-1},{$set:{unlockedSkillSlots:targetSlots,updatedAt:new Date()},$inc:{version:1}},{session});
     if(result.modifiedCount!==1)throw new ShopError('STATE_CONFLICT','Số ô vừa thay đổi',409);
     return receipt;
   });
 }
 async function equipSkill(id,{skillIds,expectedInventoryVersion}){
   if(!Array.isArray(skillIds)||skillIds.length<1||skillIds.length>5||new Set(skillIds).size!==skillIds.length||skillIds.some(x=>typeof x!=='string'||!C.skillById.has(x)))throw new ShopError('INVALID_REQUEST','Danh sách Thần Bài không hợp lệ');
   await checkEditable(id);
   const inv=await ensure(id);
   if(skillIds.length>inv.unlockedSkillSlots)throw new ShopError('NOT_ENOUGH_SLOTS','Bạn chưa mở đủ ô Thần Bài',403);
   if(skillIds.some(x=>!inv.ownedSkills.includes(x)))throw new ShopError('NOT_OWNED','Chưa mua Thần Bài',403);
   const version=Number(expectedInventoryVersion);
   if(!Number.isInteger(version)||version!==inv.version)throw new ShopError('STATE_CONFLICT','Trang bị vừa thay đổi, tải lại',409);
   const r=await inventories.findOneAndUpdate({_id:id,version},{$set:{equippedSkills:skillIds,updatedAt:new Date()},$inc:{version:1}},{returnDocument:'after'});
   if(!r)throw new ShopError('STATE_CONFLICT','Trang bị đã thay đổi',409);
   return {success:true,inventory:clean(r)};
 }
 async function equipSkin(id,{skinId,expectedInventoryVersion}){
   if(typeof skinId!=='string'||!C.skinById.has(skinId))throw new ShopError('INVALID_REQUEST','Trang phục không hợp lệ');
   await checkEditable(id);
   const inv=await ensure(id);
   if(!inv.ownedSkins.includes(skinId))throw new ShopError('NOT_OWNED','Chưa sở hữu trang phục',403);
   const version=Number(expectedInventoryVersion);
   if(!Number.isInteger(version)||version!==inv.version)throw new ShopError('STATE_CONFLICT','Trang bị vừa thay đổi, tải lại',409);
   const r=await inventories.findOneAndUpdate({_id:id,version},{$set:{equippedSkin:skinId,updatedAt:new Date()},$inc:{version:1}},{returnDocument:'after'});
   if(!r)throw new ShopError('STATE_CONFLICT','Trang phục đã thay đổi',409);
   return {success:true,inventory:clean(r)};
 }
 return {setClient,ensure,inventory,catalog,purchase,unlock,equipSkill,equipSkin,ShopError};
}
module.exports={createShopService,ShopError,starter,clean};
