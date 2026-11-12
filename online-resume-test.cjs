'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/online.js','utf8');
const ROOM_ID='012345abcdef';
function roomSnapshot(status='playing'){
 return {
  id:ROOM_ID,name:'Saloon hồi phục',bet:100,mode:'classic',revision:12,
  round:1,seat:0,status,canReady:status==='finished',ready:false,
  players:[0,1,2,3].map(i=>({name:'Người chơi '+i,guestId:'test'+i})),
  game:status==='waiting'?null:{
   hand:[0,1,4],turn:0,last:0,first:false,top:null,winner:status==='finished'?1:null,
   counts:[3,13,13,13],events:[],tableHistory:[],used:[]
  }
 };
}
function start({guest=true,facebook=false,active=ROOM_ID,serverRoom=roomSnapshot(),search='',extra=false,delayProfile=false}={}){
 const elements=new Map(),calls=[],scheduled=[];
 const element=selector=>{
  if(!elements.has(selector))elements.set(selector,{
   value:'',textContent:'',hidden:false,open:false,disabled:false,onclick:null,dataset:{},children:[],
   style:{},classList:{toggle(){},remove(){},add(){}},
   addEventListener(){},setAttribute(){},
   showModal(){this.open=true},close(){this.open=false},click(){this.onclick?.()},
   append(child){this.children.push(child)},prepend(child){this.children.unshift(child)},
   replaceChildren(...children){this.children=children}
  });
  return elements.get(selector);
 };
 const document={
  querySelector:element,querySelectorAll:()=>[],
  createElement(tag){return {tagName:tag.toUpperCase(),dataset:{},textContent:'',className:'',onclick:null,
   append(child){this.children??=[];this.children.push(child)},prepend(){}}}
 };
 const storage=new Map();
 if(guest)storage.set('paw-online-guest-v2','session-token');
 if(extra)storage.set('paw-extra-table','my-other-game');
 const sessionStorage={
  getItem:key=>storage.get(key)||null,setItem:(key,val)=>storage.set(key,String(val)),
  removeItem:key=>storage.delete(key)
 };
 let resolveProfile;
 const profileGate=delayProfile?new Promise(resolve=>resolveProfile=resolve):null;
 async function fetch(url,opts={}){
  const path=String(url);calls.push({path,opts});
  let payload;
  if(path==='/api/me'){
   if(profileGate)await profileGate;
   payload={coins:9900,active};
  }else if(path==='/api/room?id='+ROOM_ID)payload=serverRoom;
  else throw Error('Unexpected API call: '+path);
  return {ok:true,json:async()=>structuredClone(payload)};
 }
 const window={};
 if(facebook)window.PawFacebook={};
 const location={protocol:'https:',origin:'https://pawparty.vercel.app',search};
 const context={document,window,location,fetch,URLSearchParams,
  sessionStorage,localStorage:{removeItem(){}},navigator:{clipboard:{writeText:async()=>{}}},
  setTimeout:(fn,ms)=>{scheduled.push({fn,ms});return scheduled.length},
  clearTimeout(){}};
 vm.runInNewContext(source,context,{filename:'online.js'});
 return {element,window,location,calls,scheduled,releaseProfile:()=>resolveProfile?.()};
}
async function runBoot(options){
 const s=start(options);
 const startup=s.scheduled.find(job=>job.ms===0);
 assert(startup,'Startup must schedule room restoration');
 await startup.fn();
 return s;
}
(async()=>{
 for(const status of ['waiting','playing','finished']){
  const s=await runBoot({serverRoom:roomSnapshot(status)});
  assert.equal(s.window.PawOnlineAuth.currentRoom(),ROOM_ID,'Restore '+status);
  assert.equal(s.element('#lobby').hidden,true);
  assert.equal(s.element('#game').hidden,false);
  assert.equal(s.element('#roomTitle').textContent,'Saloon hồi phục');
  assert.equal(s.element('#players').children.length,3,'All other seats rendered');
  assert.equal(s.element('#hand').children.length,status==='playing'?3:0);
  assert.equal(s.element('#onlineReady').hidden,status!=='finished');
  assert.equal(typeof s.element('#play').onclick,'function');
  assert.equal(s.calls.filter(c=>c.path==='/api/me').length,1);
  assert.equal(s.calls.filter(c=>c.path.startsWith('/api/room?')).length,2,
   'One authoritative restore and one initial poll');
  assert(s.calls.every(c=>c.path!=='/api/register'&&c.path!=='/api/create'));
 }
 const fb=await runBoot({guest:false,facebook:true});
 assert.equal(fb.window.PawOnlineAuth.currentRoom(),ROOM_ID);
 assert(fb.calls.every(c=>c.opts.credentials==='same-origin'));
 assert(fb.calls.every(c=>c.path!=='/api/register'),'Facebook resume must never create a guest');

 const missing=await runBoot({guest:false,facebook:false});
 assert.equal(missing.window.PawOnlineAuth.currentRoom(),null);
 assert.equal(missing.calls.length,0,'Anonymous page must not request protected room');

 const noRoom=await runBoot({active:null});
 assert.equal(noRoom.window.PawOnlineAuth.currentRoom(),null);
 assert.equal(noRoom.calls.filter(c=>c.path.startsWith('/api/room?')).length,0);

 const sameRoomInvite=await runBoot({search:'?room='+ROOM_ID});
 assert.equal(sameRoomInvite.window.PawOnlineAuth.currentRoom(),ROOM_ID,'Reload of the current invitation room must recover automatically');
 assert.equal(sameRoomInvite.element('#onlineDialog').open,false,'Recovery closes the invitation modal');
 assert(sameRoomInvite.calls.every(c=>c.path!=='/api/register'&&c.path!=='/api/join'),'Recovery must not create a second account or join request');

 const invite=await runBoot({search:'?room=aaaaaaaaaaaa'});
 assert.equal(invite.window.PawOnlineAuth.currentRoom(),null);
 assert.equal(invite.calls.filter(c=>c.path.startsWith('/api/room?')).length,0,'A different invitation must not restore the old room');
 assert(invite.calls.every(c=>c.path!=='/api/create'&&c.path!=='/api/register'),'Different invitation must not create an account or room');
 assert.equal(invite.element('#onlineCode').value,'aaaaaaaaaaaa');
 assert.equal(invite.element('#onlineDialog').open,true);

 const other=await runBoot({extra:true});
 assert.equal(other.window.PawOnlineAuth.currentRoom(),null);
 assert.equal(other.calls.length,0,'Another table session must not be hijacked');
 const extraLink=await runBoot({search:'?extraTable=123'});
 assert.equal(extraLink.calls.length,0);

 // A manual action while /me is pending prevents the late resume from replacing UI.
 const race=start({delayProfile:true});
 const task=race.scheduled.find(job=>job.ms===0).fn();
 assert.equal(await race.window.PawOnlineAuth.resume(),false,'Second resume must be rejected');
 assert.equal(race.calls.filter(c=>c.path==='/api/me').length,1);
 race.releaseProfile();
 assert.equal(await task,true);
 assert.equal(race.window.PawOnlineAuth.currentRoom(),ROOM_ID);
 console.log('PASS: guest/Facebook room restoration, waiting/playing/finished, invites, other games and single-flight recovery');
})().catch(e=>{console.error(e);process.exitCode=1});
