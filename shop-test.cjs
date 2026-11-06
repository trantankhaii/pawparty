'use strict';
const assert=require('node:assert/strict');
const {createShopService,ShopError}=require('./shop-service.cjs');
const maps={users:new Map([['u1',{_id:'u1',coins:10000,active:null}]]),inventories:new Map(),shopTransactions:new Map(),rooms:new Map()};
const matches=(doc,query)=>Object.entries(query).every(([key,value])=>{
 if(key==='session')return true;
 if(value&&typeof value==='object'&&!Array.isArray(value)){
  if('$gte'in value)return doc[key]>=value.$gte;
  if('$ne'in value)return !doc[key]?.includes?.(value.$ne)&&doc[key]!==value.$ne;
 }
 return doc[key]===value;
});
function collection(name){
 const map=maps[name];
 function modify(doc,update,insert=false){
  if(insert&&update.$setOnInsert)Object.assign(doc,structuredClone(update.$setOnInsert));
  if(update.$set)Object.assign(doc,update.$set);
  if(update.$inc)for(const [k,v] of Object.entries(update.$inc))doc[k]=(doc[k]||0)+v;
  if(update.$addToSet)for(const [k,v] of Object.entries(update.$addToSet)){doc[k]??=[];if(!doc[k].includes(v))doc[k].push(v)}
 }
 return {
  async findOne(query){return [...map.values()].find(d=>matches(d,query))||null},
  async updateOne(query,update,options={}){
    let d=[...map.values()].find(x=>matches(x,query));const exists=!!d;
    if(!d&&options.upsert){d={_id:query._id};map.set(d._id,d);modify(d,update,true);}
    else if(d)modify(d,update);
    return {matchedCount:exists?1:0,modifiedCount:exists?1:0,upsertedCount:!exists&&d?1:0};
  },
  async findOneAndUpdate(query,update){
    const d=[...map.values()].find(x=>matches(x,query));
    if(!d)return null;modify(d,update);return structuredClone(d);
  },
  async insertOne(doc){
    if(map.has(doc._id))throw Object.assign(new Error('duplicate'),{code:11000});
    map.set(doc._id,structuredClone(doc));return {insertedId:doc._id};
  }
 };
}
const db={collection};
const srv=createShopService(db);
srv.setClient({startSession(){return {withTransaction:fn=>fn(),endSession:async()=>{}}}});
async function test(){
 const initial=await srv.inventory('u1');
 assert.deepEqual(initial.equippedSkills,['hide_card']);
 assert.equal(initial.unlockedSkillSlots,1);
 const c=await srv.catalog('u1');assert.equal(c.skins.length,20);assert.equal(c.skills.length,6);
 const buy=await srv.purchase('u1',{type:'skill',itemId:'secret_swap',idempotencyKey:'buy-skill-first'});
 assert.equal(buy.balance,8500);
 assert.equal(maps.users.get('u1').coins,8500);
 const duplicate=await srv.purchase('u1',{type:'skill',itemId:'secret_swap',idempotencyKey:'buy-skill-first'});
 assert.deepEqual(duplicate,buy);assert.equal(maps.users.get('u1').coins,8500);
 await assert.rejects(srv.purchase('u1',{type:'skin',itemId:'office_worker',idempotencyKey:'buy-skill-first'}),e=>e.code==='STATE_CONFLICT');
 await assert.rejects(srv.purchase('u1',{type:'skill',itemId:'secret_swap',idempotencyKey:'buy-skill-again'}),e=>e.code==='ALREADY_OWNED');
 const unlock=await srv.unlock('u1',{targetSlots:2,idempotencyKey:'unlock-second'});
 assert.equal(unlock.balance,6500);assert.equal((await srv.inventory('u1')).unlockedSkillSlots,2);
 const inv=await srv.inventory('u1');
 const equipped=await srv.equipSkill('u1',{skillIds:['hide_card','secret_swap'],expectedInventoryVersion:inv.version});
 assert.deepEqual(equipped.inventory.equippedSkills,['hide_card','secret_swap']);
 await assert.rejects(srv.equipSkill('u1',{skillIds:['hide_card','secret_swap'],expectedInventoryVersion:inv.version}),e=>e.code==='STATE_CONFLICT');
 await assert.rejects(srv.equipSkill('u1',{skillIds:['do_thanh'],expectedInventoryVersion:equipped.inventory.version}),e=>e.code==='NOT_OWNED');
 const skinBuy=await srv.purchase('u1',{type:'skin',itemId:'office_worker',idempotencyKey:'skin-purchase'});
 assert.equal(skinBuy.balance,5700);
 const current=await srv.inventory('u1');
 const skin=await srv.equipSkin('u1',{skinId:'office_worker',expectedInventoryVersion:current.version});
 assert.equal(skin.inventory.equippedSkin,'office_worker');
 await assert.rejects(srv.purchase('u1',{type:'skin',itemId:'hacker_neon',idempotencyKey:'expensive-skin'}),e=>e.code==='INSUFFICIENT_COINS');
 assert.equal(maps.users.get('u1').coins,5700);
 maps.users.get('u1').active='room_active';maps.rooms.set('room_active',{_id:'room_active',status:'playing'});
 await assert.rejects(srv.equipSkin('u1',{skinId:'gamer_hoodie',expectedInventoryVersion:skin.inventory.version}),e=>e.code==='IN_MATCH');
 console.log('PASS: shop starter items, transactional purchases, idempotency, slots, equipment and insufficient funds');
}
test().catch(e=>{console.error(e);process.exitCode=1});
