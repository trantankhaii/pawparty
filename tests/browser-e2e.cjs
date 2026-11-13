'use strict';
// Real browser/HTTP/MongoDB E2E with only GPU scene rendering isolated.
// Uses the normal Paw Party HTTP server, JavaScript UI, and four isolated contexts.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {MongoClient}=require('mongodb');
const {chromium}=require('playwright');
const uri=process.env.MONGODB_URI||'';
if(!/^mongodb:\/\/(?:127\.0\.0\.1|localhost):27017(?:\/|\?)/.test(uri))throw Error('Browser E2E requires isolated MongoDB on localhost:27017');
const name='pawparty_chromium_ci_'+crypto.randomBytes(8).toString('hex');
const base='http://127.0.0.1:3197';
const inspector=new MongoClient(uri);
let server=null,browser=null;
let logs='';
// Playwright waitForFunction can miss true values while headless tabs throttle
// animation frames. Poll through the test process and page.evaluate instead.
async function untilPage(page,predicate,arg,timeoutMs=30000){
 const deadline=Date.now()+timeoutMs;
 let lastFailure=null;
 while(Date.now()<deadline){
  try{if(await page.evaluate(predicate,arg))return true;}
  catch(e){lastFailure=e;}
  await new Promise(resolve=>setTimeout(resolve,200));
 }
 throw Error('Browser condition not observed within '+timeoutMs+'ms'+
  (lastFailure?': '+lastFailure.message:''));
}
async function waitForServer(){
 for(let i=0;i<100;i++){
  if(server.exitCode!==null)throw Error('Server exited before readiness: '+logs.slice(-1000));
  try{const r=await fetch(base+'/api/health',{signal:AbortSignal.timeout(1000)});if(r.ok&&((await r.json()).database==='ready'))return;}catch{}
  await new Promise(resolve=>setTimeout(resolve,200));
 }
 throw Error('Server did not become healthy: '+logs.slice(-1000));
}
async function getView(page,id){
 return page.evaluate(async roomId=>{
  const token=sessionStorage.getItem('paw-online-guest-v2');
  const response=await fetch('/api/room?id='+encodeURIComponent(roomId),{headers:{Authorization:'Bearer '+token},credentials:'same-origin'});
  if(!response.ok)throw Error('Room read returned HTTP '+response.status);
  return response.json();
 },id);
}
// Real API state is read by each logged-in browser identity. Actions below are
// genuine UI button clicks; rules and settlement are not patched or mocked.
async function profileFromPage(page){
 return page.evaluate(async()=>{
  const token=sessionStorage.getItem('paw-online-guest-v2');
  const response=await fetch('/api/me',{headers:{Authorization:'Bearer '+token},credentials:'same-origin'});
  if(!response.ok)throw Error('Profile HTTP '+response.status);
  return response.json();
 });
}
async function moveFromBrowser(page,view,id){
 await page.bringToFront();
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 const game=view.game;
 const expected=[...game.hand].sort((a,b)=>a-b);
 await untilPage(page,hand=>{
  const nodes=[...document.querySelectorAll('#hand [data-card]')].map(n=>Number(n.dataset.card)).sort((a,b)=>a-b);
  return nodes.length===hand.length&&nodes.every((n,i)=>n===hand[i])&&
   !document.querySelector('#game').hidden;
 },expected,30000);
 const selection=await page.evaluate(g=>{
  const options=window.TLMN.choices(g.hand,g.top,g.first);
  if(options.length){
   const cards=options[0].cards;
   for(const card of cards){
    const el=document.querySelector('#hand [data-card="'+card+'"]');
    if(!el)throw Error('Missing clickable hand card '+card);
    el.click();
   }
   return cards;
  }
  return null;
 },game);
 const route=selection?'#play':'#pass';
 await untilPage(page,selector=>!document.querySelector(selector).disabled,route,12000);
 await page.locator(route).click({force:true});
 const old=view.revision;
 const deadline=Date.now()+14000;
 while(Date.now()<deadline){
  const next=await getView(page,id);
  if(next.revision>old){
   assert.equal(next.revision,old+1,'One click must commit exactly one server action');
   assert.equal(next.game?.events?.at(-1)?.actor,view.seat,'Only the active seat should move');
   return next;
  }
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 throw Error('UI action did not commit in time: '+JSON.stringify({seat:view.seat,cards:selection,revision:old}));
}
async function openPage(context,url){
 const page=await context.newPage();
 page.setDefaultTimeout(12000);
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
 await untilPage(page,()=>!!window.PawOnlineAuth&&!!window.PawRooms,null,30000);
 return page;
}
function startAppServer(){
 server=spawn(process.execPath,['server.cjs'],{
  cwd:path.join(__dirname,'..'),env:{...process.env,AUTH_MODE:'guest',MONGODB_DB_NAME:name,PORT:'3197',
   VERCEL_ENV:'',NODE_OPTIONS:'--require '+path.join(__dirname,'browser-deal-preload.cjs')},
  stdio:['ignore','pipe','pipe']
 });
 for(const stream of [server.stdout,server.stderr])stream.on('data',c=>{logs=(logs+c.toString()).slice(-3000)});
}
async function restartAppServer(){
 const previous=server;
 const exited=new Promise(resolve=>previous.once('exit',resolve));
 if(!previous.kill())throw Error('Could not terminate temporary CI server');
 await Promise.race([
  exited,
  new Promise((_,reject)=>setTimeout(()=>reject(Error('Temporary CI server did not exit')),5000))
 ]);
 logs='';
 startAppServer();
 await waitForServer();
}
async function main(){
 await inspector.connect();
 startAppServer();
 await waitForServer();
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const contexts=[],pages=[],roomRequests=[];
 for(let i=0;i<4;i++){
  const context=await browser.newContext(i===1?{
   viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2
  }:{viewport:{width:1280,height:800}});
  await context.addInitScript(()=>{localStorage.setItem('paw-v8-graphics','low')});
  // Isolate GPU rendering so this E2E measures real browser UI, game HTTP
  // requests, MongoDB, and session recovery. 3D/WebGL is a separate release gate.
  await context.route('**/scene.js*',route=>route.fulfill({
   status:200,contentType:'text/javascript; charset=utf-8',
   body:"window.PawScene={init:async()=>({}),highlight(){},sync(){},resetTable(){},setOnTarget(){},setOnSelect(){},setPickableSeats(){},setSeat(){},setSkins(){},setTable(){},act(){},special(){}};"
  }));
  contexts.push(context);
 }
 const owner=await openPage(contexts[0],base+'/');
 pages.push(owner);
 // V10: browser-level proof that puzzle is a genuine playable lobby mode.
 assert.equal(await owner.locator('[data-launch-mode]').count(),8,'Eight live mode entry points');
 await owner.locator('#puzzleOpen').click();
 assert.equal(await owner.locator('#puzzleArena').isVisible(),true);
 assert.equal(await owner.locator('#puzzlePlay').isDisabled(),true);
 const solution=await owner.evaluate(()=>window.PawPuzzles.solve(0));
 assert.equal(solution.length,2,'First puzzle has two rounds');
 for(const cards of solution){
  for(const id of cards)await owner.locator('#puzzleHand [data-card="'+id+'"]').click({force:true});
  await owner.locator('#puzzlePlay').click({force:true});
 }
 assert.equal(await owner.locator('#puzzleArena').getAttribute('data-state'),'win');
 await owner.locator('#puzzleNext').click();
 assert.match(await owner.locator('#puzzleTitle').textContent(),/Giữ quân chủ lực/);
 const trap=await owner.evaluate(()=>{
  const P=window.PawPuzzles,state=P.start(1);
  return P.legal(1,state).find(m=>P.play(1,state,m.cards).stuck).cards;
 });
 for(const id of trap)await owner.locator('#puzzleHand [data-card="'+id+'"]').click({force:true});
 await owner.locator('#puzzlePlay').click({force:true});
 assert.equal(await owner.locator('#puzzleArena').getAttribute('data-state'),'loss');
 await owner.locator('#puzzleRetry').click();
 await owner.locator('#puzzleHint').click();
 assert.match(await owner.locator('#puzzleMessage').textContent(),/Gợi ý/);
 await owner.locator('#puzzleClose').click();
 assert.equal(await owner.locator('#puzzleArena').isVisible(),false);
 // Existing online E2E must still work unchanged after the new game mode.
 await owner.locator('#online').click();
 await owner.locator('[data-room-tab="create"]').click();
 await owner.locator('#onlineName').fill('Owner browser');
 await owner.locator('#onlineRoom').fill('Chromium thử nghiệm');
 await owner.locator('#onlineMode').selectOption('classic');
 await owner.locator('#netcreate').click();
 await untilPage(owner,()=>!!window.PawOnlineAuth.currentRoom(),null,30000);
 const id=await owner.evaluate(()=>window.PawOnlineAuth.currentRoom());
 assert.match(id,/^[a-f0-9]{12}$/);
 assert.equal(await owner.locator('#game').isVisible(),true);
 for(let i=1;i<4;i++){
  const p=await openPage(contexts[i],base+'/?room='+id);
  pages.push(p);
  // Explicitly select the invite panel even when the automatic invite modal is
  // still initializing on a slower mobile/headless browser.
  await p.evaluate(()=>{if(!document.querySelector('#onlineDialog').open)document.querySelector('#online').click()});
  await p.locator('[data-room-tab="join"]').click({force:true});
  await p.locator('#onlineCode').fill(id);
  await p.locator('#onlineName').fill('Guest browser '+i);
  await p.locator('[data-room-panel="join"]').waitFor({state:'visible'});
  const apiResponses=[];
  p.on('response',r=>{if(r.url().includes('/api/'))apiResponses.push(r.status()+' '+new URL(r.url()).pathname)});
  await p.locator('#netjoin').click({force:true});
  try{await untilPage(p,roomId=>window.PawOnlineAuth.currentRoom()===roomId,id,60000)}
  catch(error){
   const details=await p.evaluate(()=>({
    onlineMessage:document.querySelector('#onlineMessage')?.textContent,
    netNotice:document.querySelector('#netNotice')?.textContent,
    sessionToken:!!sessionStorage.getItem('paw-online-guest-v2'),
    onlineCode:document.querySelector('#onlineCode')?.value,
    activeRoom:window.PawOnlineAuth?.currentRoom?.(),
    facebookRequired:window.PawFacebook?.required?.(),
    modalOpen:document.querySelector('#onlineDialog')?.open
   }));
   throw Error('Browser '+i+' cannot join room: '+JSON.stringify({details,apiResponses}),{cause:error});
  }
  assert.equal(await p.locator('#game').isVisible(),true);
 }
 // Prevent the 35-second automatic turn timeout from making browser startup timing flaky.
 await inspector.db(name).collection('rooms').updateOne({_id:id},{$set:{deadline:Date.now()+120000}});
 for(let i=0;i<pages.length;i++){
  const p=pages[i];
  p.on('response',r=>{if(new URL(r.url()).pathname==='/api/room')roomRequests.push({seat:i,status:r.status()})});
  await p.bringToFront();
  // Headless windows in independent contexts do not reliably dispatch native focus.
  // Explicitly exercise Paw Party's real focus handler after switching to this tab.
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  try{await untilPage(p,()=>document.querySelector('#hand')?.children.length===13,null,20000)}
  catch(error){
   const ui=await p.evaluate(()=>({
    room:window.PawOnlineAuth?.currentRoom?.(),
    handChildren:document.querySelector('#hand')?.children.length,
    statusText:document.querySelector('#status')?.textContent,
    netNotice:document.querySelector('#netNotice')?.textContent,
    onlineMessage:document.querySelector('#onlineMessage')?.textContent,
    readyVisible:!document.querySelector('#onlineReady')?.hidden,
    pageHasGame:!document.querySelector('#game')?.hidden,
    hidden:document.hidden,hasFocus:document.hasFocus(),
    sessionToken:!!sessionStorage.getItem('paw-online-guest-v2'),
    handlersLoaded:!!window.PawOnlineAuth
   }));
   const state=await getView(p,id).then(v=>({status:v.status,revision:v.revision,handCount:v.game?.hand?.length,counts:v.game?.counts})).catch(e=>({error:e.message}));
   throw Error('Browser '+i+' hand not synchronized: '+JSON.stringify({ui,state,roomRequests:roomRequests.slice(-20)}),{cause:error});
  }
 }
 const views=await Promise.all(pages.map(p=>getView(p,id)));
 for(let i=0;i<4;i++){
  assert.equal(views[i].status,'playing');
  assert.equal(views[i].seat,i);
  assert.equal(views[i].game.hand.length,13);
  assert.equal(views[i].game.hands,undefined,'No client can read every hand');
  assert.deepEqual(views[i].game.counts,[13,13,13,13]);
  assert.equal(views[i].revision,views[0].revision);
 }
 const actorSeat=views[0].game.turn,actor=pages[actorSeat];
 await actor.bringToFront();
 assert(views[actorSeat].game.hand.includes(0),'3 spades must be held by opening seat');
 const fallbackVisible=await actor.locator('#hand').isVisible();
 if(fallbackVisible)await actor.locator('#hand [data-card="0"]').click({force:true});
 else await actor.evaluate(()=>document.querySelector('#hand [data-card="0"]').click());
 await untilPage(actor,()=>document.querySelector('#selectionInfo')?.textContent?.includes('1 lá'),null,16000);
 assert.equal(await actor.locator('#play').isEnabled(),true);
 await actor.locator('#play').click({force:true});
 let advanced=false;
 for(let i=0;i<40;i++){
  const v=await getView(pages[0],id);
  if(v.revision>views[0].revision){advanced=true;break;}
  await new Promise(resolve=>setTimeout(resolve,150));
 }
 assert(advanced,'First human card play must advance the authoritative revision');
 const next=await Promise.all(pages.map(p=>getView(p,id)));
 assert(next.every(v=>v.revision===views[0].revision+1),'All four browsers must see the same revision');
 assert(next.every(v=>v.game.top?.cards?.[0]===0));
 assert.equal(next[actorSeat].game.hand.length,12);
 const ownerToken=await owner.evaluate(()=>sessionStorage.getItem('paw-online-guest-v2'));
 const beforeOwner=next[0].game.hand;
 let registerCalls=0;
 const reloadResponses=[];
 owner.on('request',req=>{if(req.method()==='POST'&&req.url().endsWith('/api/register'))registerCalls++});
 owner.on('response',r=>{if(r.url().includes('/api/'))reloadResponses.push(r.status()+' '+new URL(r.url()).pathname)});
 await owner.bringToFront();
 await owner.reload({waitUntil:'domcontentloaded'});
 try{await untilPage(owner,roomId=>window.PawOnlineAuth?.currentRoom?.()===roomId,id,30000)}
 catch(error){
  const details=await owner.evaluate(async()=>{
   const token=sessionStorage.getItem('paw-online-guest-v2');
   let me;
   try{const r=await fetch('/api/me',{headers:{Authorization:'Bearer '+token}});const j=await r.json();me={status:r.status,active:j.active,error:j.error}}catch(e){me={error:e.message}}
   const before=window.PawOnlineAuth?.currentRoom?.();
   const recovered=await window.PawOnlineAuth?.resume?.();
   return {tokenPresent:!!token,authLoaded:!!window.PawOnlineAuth,facebookRequired:window.PawFacebook?.required?.(),
    before,me,manualRecovery:recovered,after:window.PawOnlineAuth?.currentRoom?.()};
  });
  throw Error('Actual Chromium owner reload failed: '+JSON.stringify({details,reloadResponses}),{cause:error});
 }
 assert.equal(await owner.locator('#game').isVisible(),true);
 assert.equal(await owner.evaluate(()=>sessionStorage.getItem('paw-online-guest-v2')),ownerToken);
 assert.deepEqual((await getView(owner,id)).game.hand,beforeOwner);
 assert.equal(await owner.locator('#hand [data-card]').count(),beforeOwner.length);
 assert.equal(registerCalls,0,'Reload must not register a second guest account');
 const phone=pages[1],phoneHand=next[1].game.hand;
 await phone.bringToFront();
 await phone.reload({waitUntil:'domcontentloaded'});
 await untilPage(phone,roomId=>window.PawOnlineAuth?.currentRoom?.()===roomId,id,40000);
 assert.deepEqual((await getView(phone,id)).game.hand,phoneHand);
 assert.equal(await phone.locator('#hand [data-card]').count(),phoneHand.length);
 // Drop network to an inactive-seat Chromium context. Another player
 // continues playing through the real UI, and the dropped browser must sync.
 const offlineSeat=(next[0].game.turn+2)%4;
 const dropped=pages[offlineSeat];
 await contexts[offlineSeat].setOffline(true);
 await dropped.bringToFront();
 await dropped.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await untilPage(dropped,()=>document.querySelector('#netNotice')?.textContent?.includes('đang thử kết nối lại'),null,20000);
 const activeSeat=next[0].game.turn;
 assert.notEqual(activeSeat,offlineSeat,'Disconnect a player who is not on turn');
 const beforePeer=await getView(pages[activeSeat],id);
 const movedWhileOffline=await moveFromBrowser(pages[activeSeat],beforePeer,id);
 assert.equal(movedWhileOffline.revision,beforePeer.revision+1);
 await contexts[offlineSeat].setOffline(false);
 await dropped.bringToFront();
 await dropped.evaluate(()=>window.dispatchEvent(new Event('online')));
 await untilPage(dropped,()=>document.querySelector('#netNotice')?.textContent?.includes('Kết nối đã được khôi phục'),null,30000);
 const regained=await getView(dropped,id);
 assert.equal(regained.revision,movedWhileOffline.revision,'Recovered browser must receive latest authoritative revision');
 assert.equal(regained.game.turn,movedWhileOffline.game.turn);
 assert.equal(await dropped.evaluate(()=>window.PawOnlineAuth.currentRoom()),id);
 console.log('PASS: true Chromium offline/online recovery while another human UI turn commits');

 // Reboot the actual Node HTTP process (not just reload a browser). Four browser
 // identities, confidential hands, match revision and escrow must survive.
 const beforeRestart=await Promise.all(pages.map(p=>getView(p,id)));
 await restartAppServer();
 const afterRestart=await Promise.all(pages.map(p=>getView(p,id)));
 for(let i=0;i<4;i++){
  assert.equal(afterRestart[i].id,id);
  assert.equal(afterRestart[i].seat,i);
  assert.equal(afterRestart[i].revision,beforeRestart[i].revision,'Process restart must not reset room state');
  assert.deepEqual(afterRestart[i].game.hand,beforeRestart[i].game.hand);
  assert.deepEqual(afterRestart[i].game.counts,beforeRestart[i].game.counts);
  assert.deepEqual(afterRestart[i].game.top,beforeRestart[i].game.top);
  assert.equal(afterRestart[i].game.hands,undefined,'Restart must not leak private hands');
 }
 const turnAfterRestart=afterRestart[0].game.turn;
 const restartedMove=await moveFromBrowser(pages[turnAfterRestart],afterRestart[turnAfterRestart],id);
 assert.equal(restartedMove.revision,afterRestart[0].revision+1);
 assert.equal(restartedMove.status,'playing');
 console.log('PASS: Node HTTP process restart preserves four authenticated browser seats, secret hands and live gameplay');

 console.log('PASS: 4 real Chromium contexts (desktop + mobile), private hands, play and reload room recovery');

 // Continue the very same online room through human-vs-human settlement, not
 // merely a single accepted opening move. Use the real button listeners, then
 // verify the authoritative MongoDB-backed result and currency accounting.
 // A background room poll must not tear down the hand DOM: the gesture
 // controller depends on stable touch targets and pointer capture.
 const stablePage=pages[1];
 const nodeStableBefore=await stablePage.evaluate(()=>{
  const card=document.querySelector('#hand [data-card]');
  window.__pawCardStableRef=card;
  return Number(card.dataset.card);
 });
 await stablePage.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await untilPage(stablePage,()=>document.querySelector('#hand [data-card]')===window.__pawCardStableRef,null,12000);
 assert.equal(await stablePage.evaluate(()=>document.querySelector('#hand [data-card]')===window.__pawCardStableRef),true,
  'Polling unchanged hand must retain card DOM identity');
 assert.equal(typeof nodeStableBefore,'number');
 // Touch interaction regression: tap twice toggles the same card; a swipe
 // across adjacent cards selects multiple distinct IDs, without server writes.
 const touch=pages[1];
 const touchView=await getView(touch,id);
 await touch.bringToFront();
 const handIds=touchView.game.hand;
 assert(handIds.length>=3);
 const a=touch.locator('#hand [data-card="'+handIds[0]+'"]');
 await a.tap();
 assert.equal(await a.evaluate(el=>el.classList.contains('selected')),true,'First tap must select');
 await a.tap();
 assert.equal(await a.evaluate(el=>el.classList.contains('selected')),false,'Second tap must deselect');
 const cardBoxes=await touch.locator('#hand [data-card]').evaluateAll(nodes=>
  nodes.slice(0,3).map(el=>{const b=el.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2,id:Number(el.dataset.card)}}));
 assert.equal(cardBoxes.length,3);
 await touch.evaluate(points=>{
  const hand=document.querySelector('#hand');
  const make=(type,p)=>new PointerEvent(type,{bubbles:true,cancelable:true,
   pointerId:61,pointerType:'touch',isPrimary:true,clientX:p.x,clientY:p.y});
  hand.dispatchEvent(make('pointerdown',points[0]));
  hand.dispatchEvent(make('pointermove',points[1]));
  hand.dispatchEvent(make('pointermove',points[2]));
  hand.dispatchEvent(make('pointerup',points[2]));
 },cardBoxes);
 const selectedSwipe=await touch.locator('#hand .selected').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.card)));
 assert(selectedSwipe.length>=2,'Swipe must select at least two real hand cards');
 assert(selectedSwipe.every(card=>handIds.includes(card)),'Gesture cannot select another player card');
 await touch.locator('#clear').click({force:true});
 assert.equal(await touch.locator('#hand .selected').count(),0,'Clear removes gesture selection');
 console.log('PASS: mobile touch tap toggle, multi-card swipe, and clear via live Chromium UI');

 const stake=next[0].bet;
 const initialBalances=await Promise.all(pages.map(profileFromPage));
 assert(initialBalances.every(u=>u.coins===10000-stake),'Each player escrows one stake');
 let current=await getView(pages[0],id),moves=0;
 const gameDeadline=Date.now()+240000;
 while(current.status==='playing'&&moves<200&&Date.now()<gameDeadline){
  const actorIndex=current.game.turn;
  const seated=await getView(pages[actorIndex],id);
  assert.equal(seated.revision,current.revision,'Actor must use the authoritative current revision');
  assert.equal(seated.seat,actorIndex);
  current=await moveFromBrowser(pages[actorIndex],seated,id);
  moves++;
  if(moves%20===0)console.log('MATCH: '+moves+' human UI turns committed, revision '+current.revision);
 }
 assert.equal(current.status,'finished','Full browser match must settle within 200 UI actions');
 const winner=current.game.winner;
 assert(Number.isInteger(winner)&&winner>=0&&winner<4,'Winner seat must be valid');
 assert.equal(current.game.hand.length,0,'Winner has emptied their private hand');
 const afterBalances=await Promise.all(pages.map(profileFromPage));
 for(let i=0;i<4;i++){
  assert.equal(afterBalances[i].coins,10000-stake+(i===winner?4*stake:0),
   'Real MongoDB credits the winner exactly once and charges each stake once');
 }
 const finishDb=await inspector.db(name).collection('rooms').findOne({_id:id});
 assert.equal(finishDb.status,'finished');
 assert.equal(finishDb.game.winner,winner);
 assert.equal(finishDb.previousWinner,finishDb.players[winner].id);
 assert.equal(finishDb.rematch,true);
 for(let i=0;i<4;i++){
  const player=pages[i];
  await player.bringToFront();
  await player.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await untilPage(player,()=>!document.querySelector('#onlineReady').hidden,null,30000);
  await player.locator('#onlineReady').click({force:true});
  await untilPage(player,()=>document.querySelector('#onlineReady').disabled ||
   document.querySelector('#game')?.classList.contains('online-idle')===false,null,12000);
 }
 const newRound=await getView(pages[0],id);
 assert.equal(newRound.status,'playing','All-ready must actually launch the next round');
 assert.equal(newRound.round,current.round+1,'Rematch must increment round number');
 assert.equal(newRound.game.turn,winner,'Previous winner opens the rematch');
 const rematchBalances=await Promise.all(pages.map(profileFromPage));
 for(let i=0;i<4;i++){
  assert.equal(rematchBalances[i].coins,afterBalances[i].coins-stake,
   'Rematch escrow must debit one stake per player');
 }
 console.log('PASS: 4 browser-human UI match '+moves+' actions, winner settlement, one wallet reward, all-ready rematch and escrow');

}
(async()=>{
 try{await main()}catch(e){console.error('FAIL: Chromium end-to-end',e);process.exitCode=1}
 finally{
  if(browser)await browser.close().catch(()=>{});
  if(server){server.kill();await new Promise(resolve=>{if(server.exitCode!==null)return resolve();server.once('exit',resolve);setTimeout(resolve,2000)})}
  try{await inspector.db(name).dropDatabase()}catch(e){console.error('Cleanup failed:',e.message);process.exitCode=1}
  await inspector.close().catch(()=>{});
 }
})();
