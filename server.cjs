const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');const {MongoClient}=require('mongodb');const G=require('./game.cjs');const {createShopService}=require('./shop-service.cjs');const {createFacebookAuth}=require('./facebook-auth.cjs');
const {createService:createExtraTables,isMode:isExtraMode}=require('./tables.cjs');
const {createBotGames}=require('./bot-game.cjs');
const Ads=require('./reward-ads.cjs');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const secret=(value,salt)=>crypto.scryptSync(value,salt,32).toString('hex');
const error=m=>{throw new Error(m)};
async function createHandler(){if(process.env.VERCEL_ENV==='production'&&process.env.AUTH_MODE!=='facebook')throw new Error('Production requires AUTH_MODE=facebook');if(!process.env.MONGODB_URI)throw new Error('Cần MONGODB_URI trong .env');const client=new MongoClient(process.env.MONGODB_URI);await client.connect();const db=client.db(process.env.MONGODB_DB_NAME||'pawparty'),users=db.collection('users'),rooms=db.collection('rooms');await users.createIndex({tokenHash:1},{unique:true});await rooms.createIndex({status:1,locked:1});await rooms.createIndex({status:1,visibility:1,updatedAt:-1});
async function transaction(fn){const session=client.startSession();try{return await session.withTransaction(()=>fn(session))}finally{await session.endSession()}}
async function settle(room,session){
 if(room.status!=='playing'||room.game.winner===null)return;
 const winner=room.players[room.game.winner];
 room.status='finished';
 room.rematch=true;
 room.previousWinner=winner.id;
 for(const player of room.players)player.ready=false;
 await users.updateOne({_id:winner.id},{$inc:{coins:room.bet*4}},{session});
}
async function beginRound(room,session){
 if(room.players.length!==4)return;
 if(room.rematch){
  for(const player of room.players){
   const profile=await users.findOne({_id:player.id},{session});
   if(!profile||profile.coins<room.bet){
    room.status='finished';
    for(const member of room.players)member.ready=false;
    return;
   }
  }
  await users.updateMany({_id:{$in:room.players.map(player=>player.id)}},{$inc:{coins:-room.bet}},{session});
 }
 for(const player of room.players){
  const inventory=await shop.ensure(player.id,session);
  player.skillIds=[...(inventory.equippedSkills||['hide_card'])];
  player.skinId=inventory.equippedSkin||'gamer_hoodie';
  player.ready=false;
 }
 room.status='playing';
 room.round=(room.round||0)+1;
 room.deadline=Date.now()+35000;
 room.game=G.deal(room.players.findIndex(player=>player.id===room.previousWinner));
 const white=room.game.hands.map(G.R.instant).findIndex(Boolean);
 if(white>=0)room.game.winner=white;
 await settle(room,session);
}
async function advance(id,uid){await transaction(async session=>{const room=await rooms.findOne({_id:id},{session});if(!room||!room.players.some(p=>p.id===uid)||room.status!=='playing'||room.deadline>Date.now())return;const g=room.game;G.play(g,g.turn,g.top?null:G.R.choices(g.hands[g.turn],null,g.first)[0].cards);room.deadline=Date.now()+35000;room.revision++;await settle(room,session);await rooms.replaceOne({_id:room._id},room,{session});});}
await db.collection('registrationLimits').createIndex({expires:1},{expireAfterSeconds:0});
const fb=createFacebookAuth(db,users);await fb.init();const fbRequired=process.env.AUTH_MODE==='facebook';
const extraRooms=db.collection('extraTables');
const extraTables=createExtraTables({rooms:extraRooms,users,transaction});
const shop=createShopService(db);shop.setClient(client);const botGames=createBotGames({users,shop,transaction}),rewards=Ads.createRewards({users,transaction});await db.collection('shopTransactions').createIndex({userId:1,createdAt:-1});
return async(req,res)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))};try{const url=new URL(req.url,'http://local');if(!url.pathname.startsWith('/api/')&&url.pathname!=='/ads.txt'){const allowed=new Set(['index.html','privacy.html','app.js','scene.js','rules.js','puzzle-core.js','puzzle.js','style.css','mobile.css','online.js','ui.js','audio.js','room-list.js','saloon-npcs.js','saloon-scene.js','effects.js','shop.js','god-cards.js','costumes.js','characters.js','artwork.js','skill-fx.js','facebook-ui.js','tables-ui.js','tables-scene.js','reward-ads.js']);const file=url.pathname==='/'?'index.html':url.pathname.slice(1);if(!allowed.has(file)){res.writeHead(404);return res.end()}const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};res.writeHead(200,{'Content-Type':types[path.extname(file)]+'; charset=utf-8'});return fs.createReadStream(path.join(__dirname,file)).pipe(res)}
let body={};if(req.method==='POST'){if(req.body!==undefined){body=typeof req.body==='string'?JSON.parse(req.body):req.body;if(JSON.stringify(body).length>12000)error('Yêu cầu quá lớn')}else{let data='';for await(const chunk of req){data+=chunk;if(data.length>12000)error('Yêu cầu quá lớn')}body=JSON.parse(data||'{}')}if(!body||Array.isArray(body)||typeof body!=='object')error('Yêu cầu không hợp lệ');if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)error('Origin không hợp lệ')}
if(await fb.handle(req,res,url))return;
if(req.method==='GET'&&['/ads.txt','/api/ads/txt'].includes(url.pathname)){
 const {client}=Ads.config();
 if(!/^ca-pub-\d{16}$/.test(client))return send(404,{error:'Chưa cấu hình nhà xuất bản.'});
 res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8'});
 return res.end('google.com, '+client.slice(3)+', DIRECT, f08c47fec0942fa0\n');
}
if(req.method==='GET'&&url.pathname==='/api/ads/config'){
 const config=Ads.config();return send(200,config.enabled?{...config,reward:Ads.REWARD}:{enabled:false});
}
if(req.method==='GET'&&url.pathname==='/api/health')return send(200,{ok:true,database:'ready',authMode:fbRequired?'facebook':'guest'});
if(req.method==='GET'&&url.pathname==='/api/rooms'){
  const page=Math.max(1,Math.min(100,Number.parseInt(url.searchParams.get('page'),10)||1));
  const limit=Math.max(1,Math.min(30,Number.parseInt(url.searchParams.get('limit'),10)||12));
  const filter={status:'waiting','players.0':{$exists:true},'players.3':{$exists:false},
    $or:[{visibility:'public'},{visibility:{$exists:false},locked:false}]};
  const min=Number(url.searchParams.get('betMin')),max=Number(url.searchParams.get('betMax'));
  if(url.searchParams.has('betMin')&&Number.isFinite(min)&&min>=0)filter.bet={...filter.bet,$gte:min};
  if(url.searchParams.has('betMax')&&Number.isFinite(max)&&max>=0)filter.bet={...filter.bet,$lte:max};
  if(url.searchParams.get('unlockedOnly')==='true')filter.locked=false;
  const mode=url.searchParams.get('mode');
  if(['classic','skill'].includes(mode))filter.mode=mode;
  const extraFilter={visibility:'public',phase:'open','players.0':{$exists:true},'players.4':{$exists:false}};
  if(filter.bet)extraFilter.bet=filter.bet;
  if(filter.locked===false)extraFilter.locked=false;
  if(isExtraMode(mode))extraFilter.mode=mode;
  const query=(collection,criteria)=>collection.find(criteria).sort({createdAt:-1}).limit(page*limit+1).toArray();
  const [oldRows,newRows]=await Promise.all([
   isExtraMode(mode)?[]:query(rooms,filter),
   mode&&!isExtraMode(mode)?[]:query(extraRooms,extraFilter)
  ]);
  const result=[...oldRows,...newRows].sort((a,b)=>b.createdAt-a.createdAt||b._id.localeCompare(a._id));
  return send(200,{page,limit,rooms:result.slice((page-1)*limit,page*limit).map(r=>({
   id:r._id,name:r.name,bet:r.bet,locked:!!r.locked,status:r.status||r.phase,
   playerCount:r.players.length,maxPlayers:isExtraMode(r.mode)?5:4,mode:r.mode||'legacy',createdAt:r.createdAt
  })),hasMore:result.length>page*limit});
}
if(req.method==='GET'&&url.pathname==='/api/room-info'){
  const id=String(url.searchParams.get('id')||'').trim();
  if(!/^[0-9a-f]{12}$/.test(id))return send(400,{error:'Mã phòng không hợp lệ'});
  const r=await rooms.findOne({_id:id})||await extraRooms.findOne({_id:id});
  if(!r)return send(404,{error:'Không tìm thấy phòng'});
  return send(200,{id:r._id,name:r.name,bet:r.bet,locked:!!r.locked,status:r.status||r.phase,mode:r.mode||'legacy',playerCount:r.players?.length||0,maxPlayers:isExtraMode(r.mode)?5:4});
}
if(req.method==='POST'&&url.pathname==='/api/register'){if(fbRequired)return send(403,{error:'Paw Party yêu cầu đăng nhập Facebook',code:'FACEBOOK_REQUIRED'});const now=Date.now(),ip=String(process.env.VERCEL?req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress:req.socket.remoteAddress);const key=hash(ip+':'+Math.floor(now/60000));const limit=await db.collection('registrationLimits').findOneAndUpdate({_id:key},{$inc:{count:1},$setOnInsert:{expires:new Date(now+120000)}},{upsert:true,returnDocument:'after'});if(limit.count>8)return send(429,{error:'Thử đăng ký lại sau một phút'});const name=String(body.name||'').trim().slice(0,24);if(!name)error('Nhập tên');const token=crypto.randomBytes(32).toString('hex'),id=crypto.randomUUID();await users.insertOne({_id:id,name,tokenHash:hash(token),coins:10000,active:null});return send(200,{token,name,coins:10000})}
let user;
if(fbRequired){user=await fb.authenticated(req);if(!user)return send(401,{error:'Đăng nhập Facebook để chơi',code:'FACEBOOK_REQUIRED'});}
else{const token=req.headers.authorization?.replace(/^Bearer /,'');if(!token)return send(401,{error:'Cần đăng nhập khách'});user=await users.findOne({tokenHash:hash(token)});if(!user)return send(401,{error:'Phiên không hợp lệ'});}
if(req.method==='GET'&&url.pathname==='/api/shop')return send(200,await shop.catalog(user._id));
if(req.method==='GET'&&url.pathname==='/api/inventory')return send(200,await shop.inventory(user._id));
if(req.method==='GET'&&url.pathname==='/api/me'){const inv=await shop.inventory(user._id);return send(200,{name:user.name,avatar:user.facebookAvatar||null,facebook:!!user.facebookId,coins:user.coins,active:user.active,equippedSkin:inv.equippedSkin,unlockedSkillSlots:inv.unlockedSkillSlots});}
if(req.method==='GET'&&url.pathname==='/api/room'){await advance(url.searchParams.get('id'),user._id);const room=await rooms.findOne({_id:url.searchParams.get('id')});if(!room)error('Không tìm thấy phòng');return send(200,G.view(room,user._id))}
if(req.method==='POST'&&url.pathname.startsWith('/api/bot/'))return send(200,await botGames(url.pathname.slice(9),user,body));
if(req.method==='POST'&&url.pathname.startsWith('/api/ads/'))return send(200,await rewards(url.pathname.slice(9),user,body));
if(req.method==='POST'&&url.pathname.startsWith('/api/tables/'))return send(200,await extraTables(url.pathname.slice('/api/tables/'.length),user,body));
if(req.method!=='POST')return send(404,{error:'Không tìm thấy API'});
if(url.pathname==='/api/shop/buy')return send(200,await shop.purchase(user._id,body));
if(url.pathname==='/api/inventory/unlock-slot')return send(200,await shop.unlock(user._id,body));
if(url.pathname==='/api/inventory/equip-skill')return send(200,await shop.equipSkill(user._id,body));
if(url.pathname==='/api/inventory/equip-skin')return send(200,await shop.equipSkin(user._id,body));
if(typeof body.id==='string'||typeof body.roomId==='string')await advance(body.id||body.roomId,user._id);
const result=await transaction(async session=>{const u=await users.findOne({_id:user._id},{session});
if(['/api/create','/api/join','/api/quick'].includes(url.pathname)){
if(u.active){const active=await rooms.findOne({_id:u.active},{session});if(active&&(active.status!=='finished'||active.rematch)&&active.players.some(p=>p.id===u._id)){if(url.pathname==='/api/join'&&String(body.id)!==active._id)error('Bạn đang ở phòng '+active._id+'. Hãy rời phòng đó trước khi vào phòng khác.');if(url.pathname==='/api/create')error('Bạn đang ở phòng '+active._id+'. Hãy rời phòng đó trước khi tạo phòng mới.');return G.view(active,u._id);}await users.updateOne({_id:u._id},{$set:{active:null}},{session});}
let room;if(url.pathname==='/api/quick')room=await rooms.findOne({status:'waiting',mode:body.mode==='classic'?'classic':'skill',locked:false,'players.3':{$exists:false},bet:100,$or:[{visibility:'public'},{visibility:{$exists:false}}]},{session});if(url.pathname==='/api/join')room=await rooms.findOne({_id:String(body.id)},{session});
if(!room&&url.pathname==='/api/join')error('Không tìm thấy phòng');if(!room){const bet=url.pathname==='/api/quick'?100:Number(body.bet);if(!Number.isInteger(bet)||bet<10||bet>3000)error('Mức xu 10–3000');const password=String(body.password||'');if(password.length>64)error('Mật khẩu quá dài');const salt=crypto.randomBytes(16).toString('hex');room={_id:crypto.randomBytes(6).toString('hex'),name:String(body.name||'Bàn vui online').trim().slice(0,35)||'Bàn vui online',bet,locked:!!password,salt,passwordHash:password?secret(password,salt):null,visibility:body.visibility==='unlisted'?'unlisted':'public',mode:body.mode==='classic'?'classic':'skill',players:[],status:'waiting',revision:0,createdAt:new Date(),updatedAt:new Date(),game:null};await rooms.insertOne(room,{session});}
if(room.status!=='waiting'||room.players.length>=4)error('Phòng không còn chỗ');if(room.locked&&secret(String(body.password||''),room.salt)!==room.passwordHash)error('Sai mật khẩu');if(u.coins<room.bet)error('Không đủ xu');await users.updateOne({_id:u._id},{$inc:{coins:room.rematch?0:-room.bet},$set:{active:room._id}},{session});const inventory=await shop.ensure(u._id,session);room.players.push({id:u._id,name:u.name,avatar:u.facebookAvatar||null,skinId:inventory.equippedSkin||'gamer_hoodie',skillIds:[...(inventory.equippedSkills||['hide_card'])]});await beginRound(room,session);room.revision++;room.updatedAt=new Date();await rooms.replaceOne({_id:room._id},room,{session});return G.view(room,u._id);
}
const room=await rooms.findOne({_id:String(body.id||body.roomId)},{session});if(!room)error('Không tìm thấy phòng');const seat=room.players.findIndex(p=>p.id===u._id);if(seat<0)error('Bạn không ở phòng');
if(url.pathname==='/api/leave'){
 if(room.status==='playing')error('Ván đang chạy; hãy chơi hết ván trước khi rời.');
 if(room.status==='waiting'||room.rematch){
  const refund=room.status==='waiting'&&!room.rematch?room.bet:0;
  room.players.splice(seat,1);
  room.status='waiting';
  room.game=null;
  await users.updateOne({_id:u._id},{$inc:{coins:refund},$set:{active:null}},{session});
  room.revision++;
  room.updatedAt=new Date();
  if(room.players.length===0)await rooms.deleteOne({_id:room._id},{session});
  else await rooms.replaceOne({_id:room._id},room,{session});
 }else await users.updateOne({_id:u._id,active:room._id},{$set:{active:null}},{session});
 return {left:true};
}
if(url.pathname==='/api/ready'){
 if(room.status!=='finished'||!room.rematch||body.round!==(room.round||0))error('Ván đã thay đổi.');
 if(u.coins<room.bet)error('Không đủ xu để chơi ván tiếp theo.');
 if(!room.players[seat].ready){
  room.players[seat].ready=true;
  if(room.players.every(player=>player.ready))await beginRound(room,session);
  room.revision++;
  room.updatedAt=new Date();
  await rooms.replaceOne({_id:room._id},room,{session});
 }
 return G.view(room,u._id);
}
if(room.status!=='playing')error('Phòng chưa chơi hoặc đã kết thúc');
if(url.pathname==='/api/skills/use'){
 if(room.mode!=='skill')error('Phòng này không bật Thần Bài');
 if(typeof body.actionId!=='string'||!/^[A-Za-z0-9_-]{8,100}$/.test(body.actionId))error('Mã hành động không hợp lệ');
 // Receipts belong to the match, not the rolling animation-event buffer.
 room.game.skillActionIds??=room.game.events.filter(e=>e.actionId).map(e=>({actor:e.actor,actionId:e.actionId}));
 const repeated=room.game.skillActionIds.find(e=>e.actionId===body.actionId&&e.actor===seat);
 if(repeated)return {...G.view(room,u._id),replayed:true,privateResult:null};
}
if((body.expectedRevision??body.revision)!==room.revision)error('Bàn vừa thay đổi, thử lại');
let extra=null;if(url.pathname==='/api/play')G.play(room.game,seat,body.cards);
else if(url.pathname==='/api/skills/use'){
 if(room.mode!=='skill')error('Chỉ sử dụng Thần Bài trong phòng Thần Bài');
 if(typeof body.actionId!=='string'||!/^[\w-]{8,100}$/.test(body.actionId))error('Mã hành động không hợp lệ');
 const result=G.Skills.apply(room.game,seat,body.skillId,body,room.players[seat].skillIds||[]);
 extra=result.privateResult;const ev=room.game.events.at(-1);ev.actionId=body.actionId;
 room.game.skillActionIds.push({actor:seat,actionId:body.actionId});
}else error('API không hợp lệ');if(url.pathname==='/api/play')room.deadline=Date.now()+35000;room.revision++;room.updatedAt=new Date();await settle(room,session);await rooms.replaceOne({_id:room._id},room,{session});return {...G.view(room,u._id),privateResult:extra};
});send(200,result);

}catch(e){send(e.status||400,{error:/Mongo|transaction|replica/i.test(e.message)?'Lỗi cơ sở dữ liệu; kiểm tra Atlas/replica set.':e.message,...(e.code?{code:e.code}:{})})}};
}
let cached;
module.exports=async(req,res)=>{try{cached??=createHandler().catch(e=>{cached=null;throw e});return await (await cached)(req,res)}catch(e){console.error('PawParty DB init failed',{name:e?.name,code:e?.code,causeCode:e?.cause?.code});res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:process.env.VERCEL_ENV==='production'&&process.env.AUTH_MODE!=='facebook'?'Cấu hình đăng nhập Facebook trên production không hợp lệ.':'Máy chủ chưa kết nối được MongoDB. Kiểm tra cấu hình Atlas.'}));}};
if(require.main===module)http.createServer(module.exports).listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Paw Party: http://localhost:'+(process.env.PORT||3000)));

