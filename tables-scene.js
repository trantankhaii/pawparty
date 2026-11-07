
window.PawTableStage=(()=>{
'use strict';
let generation=0,stage;
const horseColors=[0x8c3c22,0x202128,0xcd9861,0xf3ede0,0x653d2a,0x555364];
const laneColors=[0xff654e,0x70aaff,0xffce66,0x99e795,0xb596f3,0x60e4dd];
async function open(host,mode,onInteract){
 close();
 const version=generation;
 let T;
 try{T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')}catch{return}
 if(version!==generation)return;
 const quality=window.PawUI?.quality||'auto';
 const max=quality==='max', low=quality==='low'||(quality==='auto'&&matchMedia('(pointer:coarse)').matches);
 let renderer;
 try{renderer=new T.WebGLRenderer({antialias:!low})}catch{return}
 const race=mode==='race',scene=new T.Scene();
 scene.background=new T.Color(race?0xaacdde:0x1e142b);
 scene.fog=new T.FogExp2(scene.background,race?.021:.045);
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=!low;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 host.replaceChildren(renderer.domElement);
 const camera=new T.PerspectiveCamera(race?48:51,1,.1,120);
 camera.position.set(...(race?[4,12,25]:[0,7,11]));
 camera.lookAt(...(race?[0,0,0]:[0,1,-1.3]));
 scene.add(camera);
 scene.add(new T.HemisphereLight(race?0xfff4d9:0xffe0bc,race?0x6b7d64:0x4d4774,race?2.2:1.65));
 const sun=new T.DirectionalLight(race?0xffe7be:0xffd693,race?2.6:2.9);
 sun.position.set(race?-6:2,13,6);sun.castShadow=!low;
 sun.shadow.mapSize.setScalar(Math.min(max?4096:2048,renderer.capabilities.maxTextureSize));
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:12,bottom:-12,near:1,far:45});
 sun.shadow.normalBias=.035;sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
 const materials=new Map();
 const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,low?12:24,low?8:16);
 const cylGeo=new T.CylinderGeometry(1,1,1,low?16:36);
 function part(parent,geo,color,x,y,z,w,h,d,metal=0){
  const key=color+':'+metal;
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,metalness:metal,roughness:metal?.36:.82}));
  const m=new T.Mesh(geo,materials.get(key));m.position.set(x,y,z);m.scale.set(w,h,d);
  m.castShadow=!low;m.receiveShadow=!low;parent.add(m);return m;
 }
 const box=(parent,...args)=>part(parent,boxGeo,...args);
 const ball=(parent,...args)=>part(parent,sphereGeo,...args);
 const cylinder=(parent,...args)=>part(parent,cylGeo,...args);
 let deckStack, standMarker;
 let cast, crowd, cup, dicePhase='open', diceAt=0, diceResult=null, diceMeshes=[], horses=[],raceStart=0,order=[],seenResult='';
 if(race){
  box(scene,0x507846,0,-.19,0,70,.30,36).castShadow=false;
  box(scene,0xae8054,0,0,0,31,.07,10).castShadow=false;
  for(let lane=0;lane<=6;lane++)box(scene,0xe5c294,0,.043,(lane-3)*1.5,30,.014,.038);
  for(let i=0;i<10;i++)box(scene,i%2?0xf9f6df:0x252b2a,12,.07,(i-4.5)*.92,.44,.02,.92);
  for(const z of [-5.2,5.2]){
   box(scene,0xf0d9ad,0,.67,z,32,.10,.14);
   for(let x=-15;x<=15;x+=2)box(scene,0xf0d9ad,x,.36,z,.10,.72,.10);
  }
  for(let tier=0;tier<5;tier++)box(scene,tier%2?0x435060:0x586678,0,.26+tier*.42,-7.2-tier*.55,26,.52,1.3);
  for(let x=-14;x<=14;x+=2){
   box(scene,0x354858,x,1.9,-10.4,.13,3.8,.13);
   box(scene,x%4?0xb53643:0xd68c3c,x,3.8,-9.2,2.1,.13,2.8);
  }
  for(let i=0;i<6;i++){
   const root=new T.Group();scene.add(root);
   const body=new T.Group();root.add(body);body.position.y=1.03;
   const color=horseColors[i],cloth=laneColors[i];
   ball(body,color,0,0,0,.79,.44,.37);
   const neck=ball(body,color,.56,.32,0,.27,.53,.24);neck.rotation.z=-.38;
   ball(body,color,.86,.69,0,.35,.23,.21);
   ball(body,0x453025,1.09,.59,0,.22,.14,.18);
   for(const z of [-.14,.14]){
    ball(body,color,.78,.91,z,.067,.18,.065);
    ball(body,0x171517,.92,.75,z*1.38,.039,.038,.025);
   }
   ball(body,0x38251c,-.86,-.06,0,.12,.54,.12).rotation.z=-.48;
   box(body,cloth,-.18,.30,0,.64,.23,.74);
   ball(body,cloth,-.17,.71,0,.24,.37,.21);
   ball(body,0xcaa586,-.08,1.04,0,.19,.20,.17);
   ball(body,cloth,-.06,1.17,0,.23,.115,.20);
   for(const z of [-.25,.25]){
    ball(body,0xe3d8bf,-.28,.49,z,.13,.26,.10).rotation.z=.55;
    ball(body,cloth,.08,.77,z,.25,.08,.072).rotation.z=-.26;
   }
   const legs=[];
   for(const x of [-.49,.48])for(const z of [-.23,.23]){
    const hip=new T.Group();hip.position.set(x,-.16,z);body.add(hip);
    cylinder(hip,color,0,-.24,0,.083,.49,.085);
    box(hip,0x252120,.035,-.49,0,.18,.16,.14);
    legs.push(hip);
   }
   root.position.set(-12,0,(i-2.5)*1.5);horses.push({root,body,legs});
  }
 }else{
  box(scene,0x272037,0,-.18,0,42,.34,32).castShadow=false;
  for(let x=-16;x<=16;x+=2)box(scene,x%4?0x372339:0x2a2338,x,.005,-3,1.93,.027,25).castShadow=false;
  box(scene,0x39233d,0,3,-12,38,6,.5);
  for(let x=-15;x<=15;x+=5){
   cylinder(scene,0x68475e,x,3,-10,.34,6,.34,.4);
   cylinder(scene,0xe5ad6c,x,.31,-10,.51,.27,.51,.7);
   cylinder(scene,0xe5ad6c,x,5.7,-10,.53,.21,.53,.7);
   ball(scene,0xffcb81,x,4.75,-9.6,.24,.35,.25);
   box(scene,0x8f4f6a,x,2.25,-11.65,2.6,3.6,.18);
  }
  cylinder(scene,0x553141,0,.60,0,1.2,1.2,1.2,.15);
  cylinder(scene,0x613b35,0,1.28,0,4.1,.32,2.55,.15);
  cylinder(scene,0xc28b4e,0,1.44,0,3.98,.12,2.48,.55);
  cylinder(scene,mode==='dice'?0x245c5a:0x16674d,0,1.51,0,3.78,.055,2.26);
  for(const x of [-2.4,-1.2,0,1.2,2.4]){
   box(scene,0xc6a87b,x,1.543,.12,.83,.012,.031);
   box(scene,0xc6a87b,x,1.543,-.68,.83,.012,.031);
   for(const offset of [-.42,.42])box(scene,0xc6a87b,x+offset,1.543,-.28,.031,.012,.80);
  }
  for(let i=0;i<5;i++){
   for(let j=0;j<4;j++)cylinder(scene,laneColors[i],(i-2)*1.15,1.56+j*.05,.86,.125,.044,.125,.18);
  }
  if(mode==='dice'){
   const faces=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
   const points=[[-1,-1],[1,1],[-1,1],[1,-1],[0,0],[-1,0],[1,0]];
   const patterns=[[4],[0,1],[0,4,1],[0,1,2,3],[0,1,2,3,4],[0,1,2,3,5,6]];
   for(let i=0;i<3;i++){
    const die=new T.Group();scene.add(die);die.position.set((i-1)*.47,1.80,-1.36);
    box(die,0xf6e4ba,0,0,0,.48,.48,.48);
    faces.forEach(([x,y,z],face)=>{
     for(const dot of patterns[face]){
      const [a,b]=points[dot].map(n=>n*.135);
      ball(die,0x282338,x?x*.244:a,y?y*.244:x?a:b,z?z*.244:y?b:b,x?.012:.033,y?.012:.033,z?.012:.033);
     }
    });
    diceMeshes.push(die);
   }
   cup=new T.Group();scene.add(cup);
   cylinder(cup,0x5f2446,0,.32,0,.74,.66,.62,.28);
   cylinder(cup,0xe1aa60,0,.07,0,.77,.10,.65,.70);
   cylinder(cup,0x9e563c,0,.68,0,.54,.075,.46,.38);
   ball(cup,0xd2a16b,-.64,.42,0,.22,.12,.10,.58);
   box(cup,0xd2a16b,-.72,.32,0,.14,.33,.10,.58);
  }else{
   deckStack=new T.Group();scene.add(deckStack);
   deckStack.position.set(-1.62,1.54,-.32);
   for(let i=0;i<12;i++)box(deckStack,i%3?0xeee1c8:0x71374d,i*.002,i*.013,0,.56,.014,.78);
   const top=box(deckStack,0x742941,0,.16,0,.56,.026,.78,.18);
   box(top,0xe9c484,0,.53,0,.83,.15,.82);
   box(top,0x742941,0,.63,0,.72,.10,.71);
   if(mode==='blackjack'){
    standMarker=new T.Group();scene.add(standMarker);
    standMarker.position.set(1.62,1.60,-.32);
    cylinder(standMarker,0xb58a48,0,0,0,.30,.10,.30,.55);
   }
  }
  cast=window.PawCharacters?.create(T,scene,{low,floorY:0,positions:[
   {x:0,z:mode==='dice'?-2.65:-3.2,species:'cat',fur:0xd8a978,muzzle:0xf0c490},
   {x:-3.8,z:-1.6,species:'dog',fur:0xc3a48c,muzzle:0xe5c4a0},
   {x:3.8,z:-1.6,species:'rabbit',fur:0xc7bdad,muzzle:0xf1bfbe},
   {x:-3.7,z:1.6,species:'pig',fur:0xe9a4b0,muzzle:0xf1bfbe},
   {x:3.7,z:1.6,species:'dog',fur:0xc69d71,muzzle:0xf1c49a},
   {x:0,z:3.2,species:'cat',fur:0xbca891,muzzle:0xe6c9a5}
  ]});
  if(mode==='dice'){
   for(const side of [-1,1]){
    for(let i=0;i<(low?2:3);i++){
     const machine=new T.Group();scene.add(machine);
     machine.position.set(side*(6.8+i*.85),0,-3.7-i*1.75);
     machine.rotation.y=-side*.42;
     box(machine,0x3e3154,0,1.15,0,1.02,2.32,.63);
     box(machine,laneColors[(i+(side>0?3:0))%6],0,1.46,.33,.92,1.47,.12,.34);
     box(machine,0x1e1932,0,1.48,.408,.73,1.18,.06);
     for(let row=0;row<5;row++)for(let col=0;col<5;col++){
      ball(machine,laneColors[(row+col+i)%6],(col-2)*.135+(row%2?.045:0),1.09+row*.17,.454,.038,.037,.018,.35);
     }
     box(machine,0xc3915c,0,.69,.42,.67,.10,.18,.5);
     ball(machine,0xe54e73,.29,.55,.49,.08,.083,.075);
    }
   }
   const positions=Array.from({length:low?3:6},(_,i)=>({
    x:(i%2?1:-1)*(4.4+Math.floor(i/2)*.68),z:-5.25-Math.floor(i/2)*.9,
    species:['cat','rabbit','dog','pig'][i%4],fur:[0xd4ac87,0xdac1a4,0xb88f79,0xd79597][i%4],muzzle:0xf0d4b1
   }));
   crowd=window.PawCharacters?.create(T,scene,{low,floorY:0,positions});
   crowd?.setSkins(['gamer_hoodie','bear_pajamas','shadow_agent','hacker_neon','gamer_hoodie','bear_pajamas']);
  }
  if(cast){
   cast.actors.forEach(actor=>{
    actor.root.visible=actor.rel===0;
    actor.root.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=!low;mesh.receiveShadow=!low}});
   });
   cast.setSkins(['shadow_agent','gamer_hoodie','hacker_neon','bear_pajamas','gamer_hoodie','gamer_hoodie']);
  }
 }
 const cardMode=['poker','blackjack','baccarat'].includes(mode);
 const hand=new T.Group(),publicCards=new T.Group();
 hand.position.set(0,-.68,-1.75);camera.add(hand);scene.add(publicCards);
 const palm=new T.Group();hand.add(palm);
 for(const side of [-1,1]){
  ball(palm,0x9e683e,side*.42,-.13,.05,.20,.16,.10);
  for(let i=0;i<3;i++)ball(palm,0xc79057,side*(.28+i*.055),-.075,.12,.041,.086,.047);
 }
 palm.visible=false;
 palm.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=false;mesh.receiveShadow=false}});
 const cardGeo=new T.PlaneGeometry(.265,.376),tableCardGeo=new T.PlaneGeometry(.54,.76);
 const art=new Map();
 const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'],suits=['♠','♣','♦','♥'];
 const name=id=>id<0?'Bài úp':ranks[Math.floor(id/4)]+suits[id%4];
 function material(id){
  if(art.has(id))return art.get(id);
  const canvas=document.createElement('canvas');canvas.width=max?512:256;canvas.height=max?720:360;
  const ctx=canvas.getContext('2d');ctx.scale(canvas.width/256,canvas.height/360);
  const fill=ctx.createLinearGradient(0,0,230,330);
  fill.addColorStop(0,id<0?'#713753':'#fffaf0');fill.addColorStop(1,id<0?'#311f3d':'#e3c994');
  ctx.fillStyle=fill;ctx.fillRect(0,0,256,360);
  ctx.strokeStyle='#bd965e';ctx.lineWidth=5;ctx.strokeRect(10,10,236,340);
  ctx.lineWidth=2;ctx.strokeRect(20,20,216,320);
  ctx.fillStyle=id<0?'#e9cc90':id%4>1?'#972640':'#203630';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 116px Georgia';
  ctx.fillText(id<0?'◆':suits[id%4],128,185);
  if(id>=0){
   ctx.font='bold 42px Georgia';ctx.fillText(name(id),53,61);
   ctx.save();ctx.translate(256,360);ctx.rotate(Math.PI);ctx.fillText(name(id),53,61);ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const result=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});
  art.set(id,result);return result;
 }
 if(standMarker){
  const tile=new T.Mesh(tableCardGeo,material(-1));
  tile.scale.set(.73,.55,1);tile.position.y=.062;tile.rotation.x=-Math.PI/2;standMarker.add(tile);
 }
 let handMeshes=[],tableMeshes=[],handKey='',tableKey='',selected=null,drawEnabled=false;
 function cardsForRoom(room){
  if(!cardMode)return;
  drawEnabled=mode==='blackjack'&&room.phase==='play'&&!!room.cards&&!room.done;
  if(standMarker)standMarker.visible=drawEnabled;
  const ids=room.phase==='open'?[]:room.cards||[];
  const nextHand=room.round+':'+ids.join(',');
  if(nextHand!==handKey){
   const old=handMeshes.map(mesh=>mesh.userData.id);
   selected=null;handKey=nextHand;handMeshes.forEach(mesh=>hand.remove(mesh));handMeshes=[];
   ids.forEach((id,i)=>{
    const mesh=new T.Mesh(cardGeo,material(id));
    const offset=i-(ids.length-1)/2;
    mesh.userData={id,x:offset*.185,y:-Math.abs(offset)*.022,arrival:performance.now()+(old.length?0:i*90),fresh:!old.includes(id)};
    mesh.position.set(mesh.userData.x,mesh.userData.y,0);
    mesh.rotation.z=-offset*.095;mesh.renderOrder=4+i;
    hand.add(mesh);handMeshes.push(mesh);
   });
  }
  palm.visible=handMeshes.length>0;
  const rows=mode==='poker'?[room.board||[]]:mode==='blackjack'?[room.dealer?[...room.dealer,...(room.phase==='play'?[-1]:[])]:[]]:
   [room.result?.player||[],room.result?.banker||[]];
  const nextTable=room.round+':'+JSON.stringify(rows);
  if(nextTable!==tableKey){
   tableKey=nextTable;publicCards.clear();tableMeshes=[];
   rows.forEach((row,r)=>row.forEach((id,i)=>{
    const mesh=new T.Mesh(tableCardGeo,material(id));
    mesh.userData={id,table:true};mesh.rotation.x=-Math.PI/2;
    mesh.position.set((i-(row.length-1)/2)*.64,1.56,rows.length===1?-.79:-.83+r*.89);
    publicCards.add(mesh);tableMeshes.push(mesh);
   }));
  }
 }
 const raycaster=new T.Raycaster(),pointer=new T.Vector2();
 const canvas=renderer.domElement;
 let touch;
 function pointerDown(e){touch={id:e.pointerId,x:e.clientX,y:e.clientY}}
 function pointerUp(e){
  if(!touch||touch.id!==e.pointerId||Math.hypot(touch.x-e.clientX,touch.y-e.clientY)>9){touch=null;return}
  touch=null;
  const rect=canvas.getBoundingClientRect();
  pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  const hit=raycaster.intersectObjects(handMeshes,false)[0];
  if(hit){
   selected=selected===hit.object?null:hit.object;
   onInteract?.('inspect',selected?name(selected.userData.id):'');
   return;
  }
  if(drawEnabled&&deckStack&&raycaster.intersectObject(deckStack,true).length){onInteract?.('hit');return}
  if(drawEnabled&&standMarker&&raycaster.intersectObject(standMarker,true).length){onInteract?.('stand');return}
  const tableHit=raycaster.intersectObjects(tableMeshes,false)[0];
  if(tableHit)onInteract?.('inspect',name(tableHit.object.userData.id));
 }
 if(cardMode){
  canvas.addEventListener('pointerdown',pointerDown);
  canvas.addEventListener('pointerup',pointerUp);
  canvas.addEventListener('pointercancel',()=>{touch=null});
  canvas.style.touchAction='manipulation';
 }
 function resize(){
  const {clientWidth:w,clientHeight:h}=host;if(!w||!h)return;
  const ratio=max?Math.min((w>h?1920:1080)/w,(w>h?1080:1920)/h):Math.min(devicePixelRatio,low?1:1.6);
  renderer.setPixelRatio(ratio);renderer.setSize(w,h);camera.aspect=w/h;
  camera.fov=w<h?(race?65:61):(race?48:51);
  camera.updateProjectionMatrix();
  const half=1.75*Math.tan(camera.fov*Math.PI/360);
  hand.position.y=-half*.44;hand.scale.setScalar(Math.min(1.2,camera.aspect*1.25));
 }
 const down=new T.Vector3(0,-1,0),grip=new T.Vector3(),worldHand=new T.Vector3();
 const upperVector=new T.Vector3(),foreVector=new T.Vector3();
 function reach(arm,target){
  const parent=arm.shoulder.parent;
  const wrist=parent.worldToLocal(target.clone()).sub(arm.shoulder.position);
  const distance=Math.max(.12,Math.min(.86,wrist.length()));
  const axis=wrist.normalize();
  const bend=new T.Vector3(0,-1,0).addScaledVector(axis,axis.y).normalize();
  const upper=.47,fore=.415;
  const along=(upper*upper-fore*fore+distance*distance)/(2*distance);
  const elbow=axis.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
  upperVector.copy(elbow).normalize();
  arm.shoulder.quaternion.setFromUnitVectors(down,upperVector);
  foreVector.copy(axis).multiplyScalar(distance).sub(elbow)
   .applyQuaternion(arm.shoulder.quaternion.clone().invert()).normalize();
  arm.elbow.quaternion.setFromUnitVectors(arm.hand.position.clone().normalize(),foreVector);
 }
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 function animateDice(now){
  if(!cup)return;
  const seconds=(now-diceAt)/1000;
  const gather=dicePhase==='shake'?smooth(seconds/.65):dicePhase==='result'?1:0;
  const shaking=dicePhase==='shake'?smooth((seconds-.65)/.25)*(1-smooth((seconds-2.05)/.57)):0;
  const open=dicePhase==='result'?smooth(seconds/.78):0;
  cup.position.set(-.84*(1-gather)-open*.96+Math.sin(now*.035)*shaking*.17,1.55+shaking*.34+open*.53,-1.44+Math.sin(now*.021)*shaking*.09);
  cup.rotation.set(shaking*Math.sin(now*.032)*.23,0,shaking*Math.sin(now*.027)*.26-open*.24);
  const dealer=cast?.actors[0];
  if(dealer){
   dealer.head.rotation.x=.18-open*.12;
   cup.updateMatrixWorld();
   grip.set(-.57,.25,0);cup.localToWorld(grip);
   const arm=dealer.leftArm;
   reach(arm,grip);
   arm.hand.getWorldPosition(worldHand);
   const correction=worldHand.sub(grip);
   if(correction.length()<.32)cup.position.add(correction);
  }
  const angles=[[-Math.PI/2,0],[Math.PI/2,0],[0,Math.PI/2],[0,-Math.PI/2],[0,0],[0,Math.PI]];
  diceMeshes.forEach((die,i)=>{
   die.visible=dicePhase==='open'||gather<.82||open>.23;
   die.position.x=(i-1)*(.47-.16*gather)+Math.sin(i*2)*.025;
   die.position.z=-1.42+Math.cos(i*2)*.12;
   const face=(diceResult?.[i]||5)-1;
   die.rotation.set(angles[face][0],0,angles[face][1]);
  });
 }
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 renderer.setAnimationLoop(now=>{
  cast?.update(now);crowd?.update(now);animateDice(now);
  if(race){
   const elapsed=now-raceStart;
   horses.forEach((horse,i)=>{
    const finish=order.indexOf(i),duration=3300+Math.max(0,finish)*240;
    const progress=finish<0?0:Math.max(0,Math.min(1,elapsed/duration));
    horse.root.position.x=-12+24*progress;
    const gait=progress>0&&progress<1?Math.sin(now*.021+i):0;
    horse.body.position.y=1.03+Math.abs(gait)*.17;
    horse.legs.forEach((leg,j)=>{leg.rotation.z=gait*(j%2===Math.floor(j/2)?-.75:.75)});
   });
  }
  for(const mesh of handMeshes){
   const m=mesh.userData;
   const progress=m.fresh?smooth((now-m.arrival)/400):1;
   const lift=mesh===selected?.12:0;
   mesh.position.x=m.x+(1-progress)*-.42;
   mesh.position.y+=(m.y+lift+(1-progress)*.48-mesh.position.y)*.23;
   mesh.position.z+=(mesh===selected?.06-mesh.position.z:-mesh.position.z)*.23;
  }
  if(deckStack)deckStack.children[12].material.emissive.setHex(drawEnabled?0x44221b:0);
  renderer.render(scene,camera);
 });
 stage={
  sync(room){
   cardsForRoom(room);
   if(cast)cast.actors.forEach((actor,i)=>{actor.root.visible=i===0||i<=room.players.length});
   if(cup&&room.phase!==dicePhase){
    dicePhase=room.phase;
    diceAt=performance.now()-(dicePhase==='shake'?Math.max(0,2800-room.shakeRemaining):0);
    diceResult=room.result?.dice||null;
   }
   const key=room.id+'-'+room.round;
   if(race&&room.phase==='result'&&seenResult!==key){
    seenResult=key;order=room.result.order;raceStart=performance.now();
   }else if(race&&room.phase==='open'){order=[]}
  },
  dispose(){
   observer.disconnect();renderer.setAnimationLoop(null);cast?.dispose();crowd?.dispose();
   for(const material of materials.values())material.dispose();
   for(const material of art.values()){material.map.dispose();material.dispose()}
   cardGeo.dispose();tableCardGeo.dispose();
   for(const geometry of [boxGeo,sphereGeo,cylGeo])geometry.dispose();
   renderer.dispose();renderer.domElement.remove();
  }
 };
 return stage;
}
function close(){generation++;stage?.dispose();stage=null}
return {open,close};
})();

