/* Paw Party v9.3 — animated saloon background cast.
   All characters are original low-poly procedural 3D models. */
(() => {
'use strict';
window.PawSaloonNPCs=(()=>{
function create(T,root,{low=false}={}){
 const group=new T.Group();group.name='Saloon life';root.add(group);
 const geos={
  sphere:new T.SphereGeometry(1,low?10:16,low?8:12),
  box:new T.BoxGeometry(1,1,1),
  cyl:new T.CylinderGeometry(1,1,1,low?10:16),
  cone:new T.ConeGeometry(1,1,low?10:16),
  torus:new T.TorusGeometry(1,.16,6,16)
 };
 const materials=new Map();
 const mat=(color,metal=false)=>{
  const key=color+'-'+(metal?1:0);
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({
   color,roughness:metal?.35:.78,metalness:metal?.52:0
  }));
  return materials.get(key);
 };
 function part(parent,type,color,x,y,z,sx,sy,sz){
  const m=new T.Mesh(geos[type],mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
 }
 const cast=[
  {role:'bartender',animal:'dog',fur:0xd8ad85,coat:0x704c36,hat:0x584230,x:-1.45,z:-10.1,angle:0,phase:.35},
  {role:'pianist',animal:'rabbit',fur:0xd5c6ae,coat:0x5a668e,hat:0x433743,x:-8.96,z:-7.25,angle:3.14,phase:2.1},
  {role:'guest',animal:'pig',fur:0xe5a1a5,coat:0x976542,hat:0x78512e,x:-7.45,z:-4.03,angle:3.14,phase:3.6},
  {role:'waiter',animal:'cat',fur:0xc5aa81,coat:0x477e73,hat:0x495c53,x:6.15,z:-7.15,angle:-.3,phase:1.3},
  {role:'bouncer',animal:'bear',fur:0xa98d73,coat:0x4e5967,hat:0x353534,x:9.9,z:-9.65,angle:-.55,phase:4.5},
  {role:'musician',animal:'fox',fur:0xd38858,coat:0x8f5d64,hat:0x43344a,x:9.45,z:-4.2,angle:-1.0,phase:2.7},
  {role:'patron',animal:'cat',fur:0xe1b8a1,coat:0x7f7a4c,hat:0x6b422b,x:-6.3,z:-8.0,angle:-.35,phase:5.6},
  {role:'walker',animal:'dog',fur:0xb9a083,coat:0x695979,hat:0x3f3947,x:7.2,z:-9.15,angle:1.6,phase:6.8}
 ];
 // The low setting deliberately retains a bartender, customer and one animated server.
 const selection=low?[cast[0],cast[2],cast[3]]:cast;
 const actors=[];
 function createActor(p,i){
  const n=new T.Group();n.name='NPC '+p.role;n.position.set(p.x,-1.12,p.z);n.rotation.y=p.angle;group.add(n);
  const torso=new T.Group();torso.position.set(0,.96,0);n.add(torso);
  part(torso,'sphere',p.coat,0,.31,0,.43,.63,.33);
  part(torso,'sphere',0xe9d6ac,0,.74,.05,.16,.13,.16);
  part(torso,'box',0xe2c99d,0,.38,.32,.08,.44,.04); // shirt trim
  part(torso,'box',0xb98f52,0,.10,.35,.01,.08,.08); // vest button
  const head=new T.Group();head.position.set(0,1.09,.07);torso.add(head);
  part(head,'sphere',p.fur,0,.09,0,.43,.46,.39);
  for(const side of [-1,1]){
   const ear=part(head,p.animal==='rabbit'?'sphere':'cone',p.fur,side*.33,.51,-.07,
    p.animal==='rabbit'?.13:.17,p.animal==='rabbit'?.42:.22,.14);
   ear.rotation.z=side*.12;
  }
  const eyes=[];
  for(const side of [-1,1]){
   part(head,'sphere',0xfdf5e4,side*.16,.16,.345,.093,.105,.034);
   const pupil=part(head,'sphere',0x202822,side*.16,.15,.374,.045,.06,.021);
   eyes.push(pupil);
   part(head,'sphere',0xffffff,side*.17,.18,.393,.012,.017,.009);
  }
  part(head,'sphere',p.animal==='pig'?0xd89190:0xecc8a0,0,-.09,.35,.22,.15,.14);
  part(head,'sphere',0x513e36,0,-.06,.486,.068,.047,.035);
  // Distinct cowboy hats, ribbons, high collars and musician feather.
  const brim=part(head,'cyl',p.hat,0,.55,-.02,.61,.052,.50);
  brim.rotation.z=(i%3-1)*.055;
  part(head,'cyl',p.hat,0,.78,-.04,.31,.30,.30);
  part(head,'cyl',i%2?0xc9b18a:0xa14738,0,.64,-.04,.323,.055,.323);
  if(p.role==='musician')part(head,'cone',0xe9c268,.26,.94,0,.07,.31,.08).rotation.z=-.45;
  function arm(side){
   const upper=new T.Group();upper.position.set(side*.43,.70,.04);torso.add(upper);
   part(upper,'sphere',p.coat,0,-.24,0,.16,.30,.17);
   const elbow=new T.Group();elbow.position.y=-.48;upper.add(elbow);
   part(elbow,'sphere',p.coat,0,-.15,.01,.13,.22,.14);
   const hand=new T.Group();hand.position.set(0,-.36,.09);elbow.add(hand);
   part(hand,'sphere',p.fur,0,0,0,.15,.13,.13);
   return {upper,elbow,hand};
  }
  const left=arm(-1),right=arm(1);
  part(n,'sphere',0x453d37,0,.93,-.05,.44,.25,.30);
  const legs=[];
  for(const side of [-1,1]){
   const leg=new T.Group();leg.position.set(side*.23,.73,.02);n.add(leg);
   part(leg,'sphere',0x4b4542,0,-.25,.05,.18,.40,.20);
   part(leg,'sphere',0x3b3030,0,-.69,.14,.20,.14,.30);
   legs.push(leg);
  }
  const bandana=part(torso,'box',0xd8b77c,0,.74,.27,.35,.07,.08);bandana.rotation.z=.08;
  const prop=new T.Group();right.hand.add(prop);
  if(p.role==='bartender'||p.role==='guest'||p.role==='patron'){
    part(prop,'cyl',0xf6e4c1,0,.04,.03,.12,.22,.12);
    part(prop,'torus',0xd8bc8b,.17,.06,.03,.095,.08,.07);
    if(p.role==='bartender')part(prop,'box',0xfaf7e8,-.09,-.16,.02,.20,.19,.04);
  }
  if(p.role==='waiter'){
    part(prop,'cyl',0xc6a16a,0,.06,0,.45,.035,.45);
    for(let j=-1;j<=1;j++)part(prop,'cyl',[0xa8dee1,0xe6cd9e,0xd69680][j+1],j*.22,.19,0,.075,.14,.075);
  }
  if(p.role==='musician'){
    part(prop,'box',0xac753f,0,.01,.13,.34,.38,.15);
    part(prop,'cyl',0x685039,.03,.02,.2,.15,.05,.15);
  }
  // Sitting spectators use actual stools and subtly bent knees.
  const sitting=['pianist','guest','patron'].includes(p.role);
  if(sitting){
   const seat=part(n,'box',0x6e4d30,0,.59,-.27,.93,.12,.77);
   part(n,'box',0x6e4d30,0,1.04,-.66,.91,.92,.13);
   for(const side of [-1,1])for(const z of [-.51,.04])part(n,'cyl',0x5e3f28,side*.33,.27,z,.06,.30,.06);
   for(const leg of legs)leg.rotation.x=-.65;
  }
  return {p,n,head,torso,left,right,legs,eyes,prop,sitting,originX:p.x,originZ:p.z};
 }
 selection.forEach((p,i)=>actors.push(createActor(p,i)));
 function update(ms){
  const t=ms*.001;
  for(const a of actors){
   const {p}=a,phase=p.phase,beat=t*.9+phase,slow=Math.sin(beat);
   a.head.rotation.y=slow*.11;
   a.head.rotation.z=Math.sin(beat*.75)*.035;
   a.torso.rotation.z=Math.sin(beat*.65)*.026;
   const blinkTime=(t+phase)%4.2;
   const blink=blinkTime<.18?1-.86*Math.sin(Math.PI*blinkTime/.18):1;
   for(const eye of a.eyes)eye.scale.y=.06*blink;
   a.left.upper.rotation.x=.05+Math.sin(t*1.3+phase)*.10;
   a.right.upper.rotation.x=.03+Math.sin(t*1.1+phase)*.10;
   a.left.elbow.rotation.x=-.25;
   a.right.elbow.rotation.x=-.28;
   if(p.role==='bartender'){
    a.right.upper.rotation.x=-.5+Math.sin(t*2.4)*.30;
    a.right.elbow.rotation.x=-.65+Math.sin(t*2.4+1)*.22;
    a.left.upper.rotation.x=-.55;
   }else if(p.role==='pianist'){
    a.left.upper.rotation.x=-.8+Math.sin(t*4.0)*.26;
    a.right.upper.rotation.x=-.8+Math.sin(t*4.2+1.2)*.24;
    a.left.elbow.rotation.x=-.7;a.right.elbow.rotation.x=-.7;
   }else if(p.role==='guest'||p.role==='patron'){
    const sip=(Math.sin(t*.85+phase)+1)/2;
    a.right.upper.rotation.x=-.2-sip*.7;
    a.right.elbow.rotation.x=-.35-sip*.4;
   }else if(p.role==='waiter'||p.role==='walker'){
    const walk=t*.58+phase;
    const dx=p.role==='walker'?.85:.50, dz=.48;
    a.n.position.x=a.originX+dx*Math.sin(walk);
    a.n.position.z=a.originZ+dz*Math.cos(walk);
    a.n.rotation.y=Math.atan2(dx*Math.cos(walk),-dz*Math.sin(walk));
    const step=Math.sin(t*4.4+phase);
    a.n.position.y=-1.12+.035*Math.abs(step);
    a.left.upper.rotation.x=step*.29;
    a.right.upper.rotation.x=(p.role==='waiter'?-.50:0)-step*(p.role==='waiter'?.07:.24);
    a.legs[0].rotation.x=-step*.28;
    a.legs[1].rotation.x=step*.28;
   }else if(p.role==='musician'){
    a.torso.rotation.z=Math.sin(t*1.8+phase)*.085;
    a.right.upper.rotation.x=-.6+Math.sin(t*3.8)*.25;
   }else if(p.role==='bouncer'){
    a.left.upper.rotation.z=-.7;a.right.upper.rotation.z=.7;
   }
  }
 }
 function dispose(){
  root.remove(group);
  for(const geo of Object.values(geos))geo.dispose();
  for(const m of materials.values())m.dispose();
 }
 return {group,update,dispose,count:actors.length};
}
return {create};
})();
})();