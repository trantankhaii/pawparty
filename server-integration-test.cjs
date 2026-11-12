'use strict';
const assert=require('node:assert/strict');
const Module=require('node:module');
const maps={extraTables:new Map(),users:new Map(),rooms:new Map(),registrationLimits:new Map(),inventories:new Map(),shopTransactions:new Map(),facebookSessions:new Map()};
function clone(x){return structuredClone(x)}
function get(obj,key){return key.split('.').reduce((o,k)=>o?.[k],obj)}
function matches(doc,query){
  return Object.entries(query).every(([key,val])=>{
    if(key==='$or')return val.some(q=>matches(doc,q));
    const actual=get(doc,key);
    if(val&&typeof val==='object'&&!Array.isArray(val)&&!(val instanceof Date)){
      if('$exists' in val&&(actual!==undefined)!==val.$exists)return false;
      if('$gte' in val&&!(actual>=val.$gte))return false;
      if('$lte' in val&&!(actual<=val.$lte))return false;
      if('$ne' in val&&(Array.isArray(actual)?actual.includes(val.$ne):actual===val.$ne))return false;
      if('$in' in val&&!val.$in.includes(actual))return false;
      return true;
    }
    return actual===val;
  });
}
function patch(doc,update,insert=false){
  if(insert&&update.$setOnInsert)Object.assign(doc,clone(update.$setOnInsert));
  if(update.$set)for(const [k,v] of Object.entries(update.$set))doc[k]=clone(v);
  if(update.$inc)for(const [k,v] of Object.entries(update.$inc))doc[k]=(doc[k]||0)+v;
  if(update.$addToSet)for(const [k,v] of Object.entries(update.$addToSet)){doc[k]??=[];if(!doc[k].includes(v))doc[k].push(v)}
}
function coll(name){
  return {
    async createIndex(){return name+'-idx'},
    async insertOne(document){const m=maps[name];if(m.has(document._id))throw Error('duplicate');m.set(document._id,clone(document));return {insertedId:document._id}},
    async findOne(query){const match=[...maps[name].values()].find(d=>matches(d,query));return match?clone(match):null},
    async updateOne(query,update,opts={}){
      const m=maps[name];let doc=[...m.values()].find(d=>matches(d,query)),existed=!!doc;
      if(!doc&&opts.upsert){doc={_id:query._id};patch(doc,update,true);m.set(doc._id,doc)}
      else if(doc)patch(doc,update);
      return {matchedCount:existed?1:0,modifiedCount:existed?1:0,upsertedCount:!existed&&doc?1:0};
    },
    async findOneAndUpdate(query,update,opts={}){
      const m=maps[name];let doc=[...m.values()].find(d=>matches(d,query));
      if(!doc&&opts.upsert){doc={_id:query._id};patch(doc,update,true);m.set(doc._id,doc)}
      else if(doc)patch(doc,update);
      return doc?clone(doc):null;
    },
    async updateMany(query,update){let count=0;for(const doc of maps[name].values())if(matches(doc,query)){patch(doc,update);count++}return {modifiedCount:count}},
    async replaceOne(query,document){if(!maps[name].has(query._id))throw Error('Missing replacement');maps[name].set(query._id,clone(document));return {modifiedCount:1}},
    async deleteOne(query){return {deletedCount:maps[name].delete(query._id)?1:0}},
    find(query){
      let results=[...maps[name].values()].filter(d=>matches(d,query)).map(clone);
      return {sort(spec){const [key,dir]=Object.entries(spec)[0];results.sort((a,b)=>(get(a,key)>get(b,key)?1:get(a,key)<get(b,key)?-1:0)*dir);return this},
        skip(n){results=results.slice(n);return this},limit(n){results=results.slice(0,n);return this},async toArray(){return results}};
    }
  };
}
class MongoClient{
 async connect(){return this}
 db(){return {collection:coll}}
 startSession(){return {
   async withTransaction(fn){const backup=Object.fromEntries(Object.entries(maps).map(([name,m])=>[name,clone(m)]));try{return await fn()}catch(e){for(const [name,m] of Object.entries(backup))maps[name]=m;throw e}},
   async endSession(){}
 }}
}
process.env.MONGODB_URI='mongodb://mockhost:27017';
process.env.MONGODB_DB_NAME='pawparty_integration_test';
// Integration fixtures explicitly run guest-mode transactions regardless of deploy-time AUTH_MODE.
process.env.AUTH_MODE='guest';
// The mocked integration server is deliberately not a production deployment.
// Vercel sets VERCEL_ENV=production during build, but this isolated test fixture
// must exercise guest mode without weakening the real server production guard.
process.env.VERCEL_ENV='';
const prev=Module.prototype.require;
Module.prototype.require=function(id){return id==='mongodb'?{MongoClient}:prev.apply(this,arguments)};
const G=require('./game.cjs');const initialDeal=G.deal;G.deal=(starter)=>{let game;do{game=initialDeal(starter)}while(game.hands.some(hand=>G.R.instant(hand)));return game};
const handler=require('./server.cjs');Module.prototype.require=prev;
async function call(method,path,body,token){
  let status=0,payload='',responseHeaders={};
  const req={method,url:path,headers:{...(token?{authorization:'Bearer '+token}:{})},socket:{remoteAddress:'127.0.0.1'},body:method==='POST'?body:undefined};
  const res={setHeader(){},writeHead(n,h){status=n;responseHeaders=h||{}},end(data){payload=data||''}};
  await handler(req,res);
  let result;try{result=JSON.parse(payload)}catch{result={raw:payload}}
  return {status,result};
}
async function success(method,path,body,token){
  const r=await call(method,path,body,token);
  assert.equal(r.status,200,method+' '+path+' '+JSON.stringify(r.result));return r.result;
}
async function main(){
  const health=await success('GET','/api/health');assert.equal(health.database,'ready');
  const auth=[];
  for(let i=0;i<4;i++){const r=await success('POST','/api/register',{name:'Player'+i});assert(r.token);auth.push(r.token)}
  const shop=await success('GET','/api/shop',null,auth[0]);assert.equal(shop.skills.length,6);assert.equal(shop.skins.length,20);
  const purchased=await success('POST','/api/shop/buy',{type:'skill',itemId:'peek_cards',idempotencyKey:'integration-buy-001'},auth[0]);
  assert.equal(purchased.balance,6000);
  const repeat=await success('POST','/api/shop/buy',{type:'skill',itemId:'peek_cards',idempotencyKey:'integration-buy-001'},auth[0]);
  assert.deepEqual(repeat,purchased);
  assert.equal((await call('POST','/api/shop/buy',{type:'skill',itemId:'secret_swap',idempotencyKey:'integration-buy-001'},auth[0])).status,409);
  const slot=await success('POST','/api/inventory/unlock-slot',{targetSlots:2,idempotencyKey:'integration-slot-002'},auth[0]);assert.equal(slot.balance,4000);
  const inv=await success('GET','/api/inventory',null,auth[0]);
  await success('POST','/api/inventory/equip-skill',{skillIds:['hide_card','peek_cards'],expectedInventoryVersion:inv.version},auth[0]);
  const owner=await success('POST','/api/create',{name:'Room Integration',bet:100,mode:'skill',visibility:'public'},auth[0]);
  assert.equal(owner.seat,0);assert.equal(owner.mode,'skill');
  const roomId=owner.id;
  const directory=await success('GET','/api/rooms?mode=skill');
  assert.equal(directory.rooms[0].id,roomId);
  assert.equal(directory.rooms[0].playerCount,1);
  assert(!JSON.stringify(directory).includes('tokenHash'));
  const seats=[owner];
  for(let i=1;i<4;i++)seats.push(await success('POST','/api/join',{id:roomId},auth[i]));
  assert.equal(seats[3].status,'playing');
  const state=()=>maps.rooms.get(roomId);
  assert.equal(state().players.length,4);
  assert.equal(state().players[0].skillIds.length,2);
  assert.equal(state().game.hands.flat().length,52);
  assert.equal(new Set(state().game.hands.flat()).size,52);
  assert.equal((await call('POST','/api/interact',{id:roomId,target:1,kind:'peek',revision:state().revision},auth[0])).status,400);
  let turn=state().game.turn;
  await success('POST','/api/play',{id:roomId,revision:state().revision,cards:[0]},auth[turn]);
  let limit=0;
  while(state().game.turn!==0&&state().status==='playing'&&limit++<5){
    const room=state(),turn=room.game.turn;
    const options=require('./game.cjs').R.choices(room.game.hands[turn],room.game.top,room.game.first);
    await success('POST','/api/play',{id:roomId,revision:room.revision,cards:options[0]?.cards??null},auth[turn]);
  }
  assert.equal(state().game.turn,0,'Turn should reach equipped player');
  const rev=state().revision;
  const effect=await success('POST','/api/skills/use',{id:roomId,expectedRevision:rev,skillId:'peek_cards',targetSeat:1,actionId:'integration-skill-0001'},auth[0]);
  assert.equal(effect.privateResult.revealedCards.length,3);
  const other=await success('GET','/api/room?id='+roomId,null,auth[1]);
  assert(!JSON.stringify(other).includes('revealedCards'));
  const replay=await success('POST','/api/skills/use',{id:roomId,expectedRevision:rev,skillId:'peek_cards',targetSeat:1,actionId:'integration-skill-0001'},auth[0]);
  assert.equal(replay.replayed,true);
  assert.equal(state().game.skillState.used[0].peek_cards,1);
  // Public animation events are bounded; receipts must survive their eviction.
  state().game.events=[];
  const oldRetry=await success('POST','/api/skills/use',{id:roomId,expectedRevision:rev,skillId:'peek_cards',targetSeat:1,actionId:'integration-skill-0001'},auth[0]);
  assert.equal(oldRetry.replayed,true);
  assert.equal(state().game.skillState.used[0].peek_cards,1);
  const forbidden=await call('POST','/api/inventory/equip-skin',{skinId:'gamer_hoodie',expectedInventoryVersion:2},auth[0]);
  assert.equal(forbidden.status,409);
  const blocked=await call('POST','/api/skills/use',{id:roomId,expectedRevision:state().revision,skillId:'do_thanh',fromCard:1,toCard:51,actionId:'integration-skill-0002'},auth[0]);
  assert.equal(blocked.status,400);
  const classic=await call('GET','/api/rooms?mode=classic');assert.equal(classic.status,200);
  console.log('PASS: API health, registration, shop, item ownership, 4-player room, God Cards, dedup and no legacy actions');
  // Reduce a hand to one card to exercise settlement and the next-round API.
  async function win(seat){
    const game=state().game;
    game.turn=seat;game.first=false;game.top=null;game.hands[seat]=[12];
    await success('POST','/api/play',{id:roomId,revision:state().revision,cards:[12]},auth[seat]);
    assert.equal(state().status,'finished');
  }
  await win(1);
  const firstRound=state().round;
  const markReady=seat=>success('POST','/api/ready',{id:roomId,round:state().round},auth[seat]);
  await markReady(0);
  const revision=state().revision;
  await markReady(0);
  assert.equal(state().revision,revision,'Repeated ready should be idempotent');
  await markReady(1);
  await markReady(2);
  assert.equal(state().status,'finished');
  await markReady(3);
  assert.equal(state().round,firstRound+1);
  assert.equal(state().game.turn,1);
  assert.equal(state().game.first,false);
  assert.equal(state().game.hands.flat().length,52);

  await win(2);
  await success('POST','/api/leave',{id:roomId},auth[0]);
  assert.equal(state().status,'waiting');
  assert.equal(state().game,null);
  assert.equal(state().players.length,3);
  const rejoined=await success('POST','/api/join',{id:roomId},auth[0]);
  assert.equal(rejoined.round,firstRound+2);
  assert.equal(state().players[state().game.turn].id,state().previousWinner);
  assert.equal(state().game.first,false);
  console.log('PASS: rematch readiness, idempotency, winner leads, leave and refill');
  // The added modes share the real API authentication and coin ledger.
  for(const mode of ['dice','race','baccarat','blackjack','poker']){
    const table=await success('POST','/api/tables/create',{mode,bet:10},auth[0]);
    const post=(route,body={},seat=0)=>success('POST','/api/tables/'+route,{id:table.id,round:table.round,...body},auth[seat]);
    const before=await success('GET','/api/me',null,auth[0]);
    await post('bet',{pick:0});
    if(mode!=='dice')await post('bet',{pick:0});
    const reserved=mode==='poker'?50:10;
    assert.equal((await success('GET','/api/me',null,auth[0])).coins,before.coins-reserved);
    let state=mode==='dice'?await post('state'):await post('start');
    if(mode==='dice'){
      assert.equal(state.phase,'shake');assert.equal(state.result,undefined);
      assert.equal((await call('POST','/api/tables/bet',{id:table.id,round:table.round,pick:1},auth[0])).status,400);
      assert.equal((await call('POST','/api/tables/reveal',{id:table.id,round:table.round},auth[0])).status,400);
      maps.extraTables.get(table.id).shakeEndsAt=Date.now()-1;
      state=await post('reveal');
      assert.deepEqual((await post('reveal')).result,state.result);
    }
    if(mode==='race'){
      assert.equal(state.phase,'racing');
      assert.equal(state.result,undefined);
      assert.equal(state.race.progress.length,6);
      assert(!Object.hasOwn(state.race,'order'));
      const activeRace=maps.extraTables.get(table.id);
      activeRace.deadline=Date.now()-1;
      activeRace.race.starts=Date.now()-50000;
      state=await post('state');
      assert.equal(new Set(state.result.order).size,6);
    }
    if(mode==='blackjack'&&state.phase==='play'){
      assert.equal(state.dealer.length,1);
      state=await post('act',{revision:state.revision,action:'stand'});
    }
    if(mode==='poker'){
      assert(state.players.some(p=>p.bot));
      assert(state.players.every(p=>!p.cards));
      for(let i=0;state.phase==='play'&&i<12;i++)state=await post('act',{revision:state.revision,action:state.due?'call':'check'});
    }
    assert.equal(state.phase,'result');
    assert.equal((await success('GET','/api/me',null,auth[0])).coins,before.coins-reserved+state.payout);
    await post('state');
    assert.equal((await success('GET','/api/me',null,auth[0])).coins,before.coins-reserved+state.payout);
    assert.equal((await post('next')).round,2);
    await post('leave');
  }
  const multi=await success('POST','/api/tables/create',{mode:'dice',bet:10},auth[0]);
  const guests=[...auth];
  for(let i=4;i<6;i++)guests.push((await success('POST','/api/register',{name:'Extra guest '+i})).token);
  for(let i=1;i<5;i++)assert.equal((await success('POST','/api/tables/join',{id:multi.id},guests[i])).players.length,i+1);
  assert.equal((await call('POST','/api/tables/join',{id:multi.id},guests[5])).status,400);
  const privateRace=await success('POST','/api/tables/create',{mode:'race',bet:100,name:'Đường đua riêng',visibility:'unlisted',password:'race-test'},auth[0]);
  assert.equal((await call('POST','/api/tables/join',{id:privateRace.id,password:'wrong'},auth[1])).status,400);
  assert.equal((await success('POST','/api/tables/join',{id:privateRace.id,password:'race-test'},auth[1])).players.length,2);
  const publicRace=await success('POST','/api/tables/create',{mode:'race',bet:100,name:'Đường đua công khai',visibility:'public'},auth[0]);
  const raceDirectory=await success('GET','/api/rooms?mode=race');
  assert.deepEqual(raceDirectory.rooms.map(r=>r.id),[publicRace.id]);
  assert.equal((await success('GET','/api/room-info?id='+privateRace.id)).locked,true);
  console.log('PASS: five online modes, 1–5 players, private cards and single coin settlement');
  const wallet=async()=> (await success('GET','/api/me',null,auth[0])).coins;
  const beforeBot=await wallet();
  const bot=await success('POST','/api/bot/start',{name:'Kiểm thử ví',bet:10,requestId:'test-1'},auth[0]);
  assert.equal(bot.status,'playing');
  assert.equal(await wallet(),beforeBot-10);
  assert.equal((await success('POST','/api/bot/start',{bet:10,requestId:'test-1'},auth[0])).id,bot.id);
  assert(!Object.hasOwn(bot.game,'hands'));
  const ownerId=maps.users.values().next().value._id;
  const botState=maps.users.get(ownerId).botRoom.game;
  botState.turn=0;botState.hands[0]=[12];botState.first=false;botState.top=null;
  const botWin=await success('POST','/api/bot/play',{id:bot.id,revision:bot.revision,cards:[12]},auth[0]);
  assert.equal(botWin.status,'finished');
  assert.equal(await wallet(),beforeBot+30);
  assert.equal((await call('POST','/api/bot/play',{id:bot.id,revision:bot.revision,cards:[12]},auth[0])).status,400);
  const rematch=await success('POST','/api/bot/start',{bet:10,previous:bot.id,requestId:'test-2'},auth[0]);
  assert.equal(rematch.game.turn,0);
  assert.equal(rematch.game.first,false);
  await success('POST','/api/bot/leave',{id:rematch.id},auth[0]);
  assert.equal(await wallet(),beforeBot+20);
  delete process.env.ADSENSE_REWARDED_ENABLED;
  assert.equal((await success('GET','/api/ads/config')).enabled,false);
  process.env.ADSENSE_CLIENT='ca-pub-0000000000000000';
  process.env.ADSENSE_REWARDED_ENABLED='true';
  const amount=await wallet();
  assert.equal((await success('GET','/api/ads/config')).enabled,false);
  assert.equal((await call('POST','/api/ads/begin',{},auth[0])).status,400);
  assert.equal((await call('POST','/api/ads/claim',{ticket:'forged'},auth[0])).status,400);
  assert.equal(await wallet(),amount);
  delete process.env.ADSENSE_CLIENT;
  delete process.env.ADSENSE_REWARDED_ENABLED;
  console.log('PASS: shared bot wallet and server settlement; unverified ad rewards stay disabled');
  // Fresh handler in Facebook-only mode: anonymous registration and every protected API must be rejected.
  process.env.AUTH_MODE='facebook';
  delete require.cache[require.resolve('./server.cjs')];
  Module.prototype.require=function(id){return id==='mongodb'?{MongoClient}:prev.apply(this,arguments)};
  const facebookHandler=require('./server.cjs');
  Module.prototype.require=prev;
  const previousHandler=handler;
  async function fbRequest(method,path,body){
    let status=0,payload='';
    const req={method,url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'},body:method==='POST'?body:undefined};
    const res={setHeader(){},writeHead(n){status=n},end(v){payload=v||''}};
    await facebookHandler(req,res);
    return {status,data:JSON.parse(payload||'{}')};
  }
  const fbHealth=await fbRequest('GET','/api/health');
  assert.equal(fbHealth.status,200);
  assert.equal(fbHealth.data.authMode,'facebook');
  const registerDenied=await fbRequest('POST','/api/register',{name:'Bypass'});
  assert.equal(registerDenied.status,403);
  assert.equal(registerDenied.data.code,'FACEBOOK_REQUIRED');
  for(const [method,path,body] of [
    ['GET','/api/me',undefined],['GET','/api/inventory',undefined],
    ['GET','/api/shop',undefined],['POST','/api/create',{name:'Bypass',bet:100}]
  ]){
    const denied=await fbRequest(method,path,body);
    assert.equal(denied.status,401,method+' '+path+' is protected');
    assert.equal(denied.data.code,'FACEBOOK_REQUIRED');
  }
  const authConfig=await fbRequest('GET','/api/auth/config');
  assert.equal(authConfig.status,200);
  assert.equal(authConfig.data.required,true);
  console.log('PASS: Facebook-only backend blocks anonymous registration, game, profile, inventory and shop');
  // A production deployment with a missing AUTH_MODE must never reopen guest access.
  const accountCount=maps.users.size;
  process.env.VERCEL_ENV='production';
  process.env.AUTH_MODE='guest';
  delete require.cache[require.resolve('./server.cjs')];
  Module.prototype.require=function(id){return id==='mongodb'?{MongoClient}:prev.apply(this,arguments)};
  const lockedProductionHandler=require('./server.cjs');
  Module.prototype.require=prev;
  let lockedStatus=0,lockedText='';
  await lockedProductionHandler(
    {method:'POST',url:'/api/register',headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'},body:{name:'Guest bypass'}},
    {writeHead(code){lockedStatus=code},end(data){lockedText=data||''},setHeader(){}}
  );
  assert.equal(lockedStatus,503);
  assert.match(JSON.parse(lockedText).error,/Facebook/);
  assert.equal(maps.users.size,accountCount);
  delete process.env.VERCEL_ENV;
  console.log('PASS: production fails closed when Facebook auth mode is missing');
  process.env.AUTH_MODE='guest';
}
main().catch(e=>{console.error(e);process.exitCode=1});


