/* Paw Party v9.3 — animated saloon background cast.
   All characters are original low-poly procedural 3D models. */
(() => {
'use strict';
window.PawSaloonNPCs=(()=>{
function create(T,root,{low=false,maxHD=false}={}){
 const group=new T.Group();group.name='Saloon life';root.add(group);
 const geos={
  sphere:new T.SphereGeometry(1,low?10:maxHD?24:16,low?8:maxHD?18:12),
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
  {role:'cleaner',animal:'dog',fur:0xb9a083,coat:0x695979,hat:0x3f3947,x:7.2,z:-9.15,angle:1.6,phase:6.8}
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
   part(hand,'sphere',p.fur,0,0,0,.13,.11,.115);
   part(hand,'sphere',p.fur,-side*.087,.043,.055,.055,.08,.056);
   for(let i=0;i<3;i++)part(hand,'sphere',p.fur,(i-1)*.055,-.064,.045,.036,.060,.060);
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
  const cloth=new T.Group();left.hand.add(cloth);
  if(p.role==='bartender'||p.role==='guest'||p.role==='patron'){
    part(prop,'cyl',0xf6e4c1,0,.04,.03,.12,.22,.12);
    part(prop,'torus',0xd8bc8b,.17,.06,.03,.095,.08,.07);
    if(p.role==='bartender')part(cloth,'box',0xfaf7e8,0,-.07,.08,.22,.16,.07);
  }
  if(p.role==='waiter'){
    prop.position.set(-.12,.02,.08);
    part(prop,'cyl',0xc6a16a,0,.11,0,.45,.055,.45);
    for(let j=-1;j<=1;j++)part(prop,'cyl',[0xa8dee1,0xe6cd9e,0xd69680][j+1],j*.22,.19,0,.075,.14,.075);
  }
  if(p.role==='musician'){
    torso.add(prop);
    prop.position.set(-.03,.23,.43);prop.rotation.z=-.23;
    part(prop,'sphere',0xac753f,.13,0,0,.34,.26,.10);
    part(prop,'sphere',0xca8d48,-.12,0,0,.24,.20,.10);
    part(prop,'sphere',0x302821,.035,0,.091,.09,.09,.018);
    part(prop,'box',0x87562f,-.42,.02,0,.62,.085,.075);
    part(prop,'box',0xb98149,-.75,.02,0,.16,.13,.075);
    for(let j=0;j<4;j++)part(prop,'box',0xe8d8b0,-.31,j*.017-.02,.105,1.04,.005,.005);
  }
  if(p.role==='cleaner'){
   part(prop,'cyl',0x815934,0,-.53,0,.028,1.66,.028);
   part(prop,'box',0xc09a64,0,-1.35,0,.33,.11,.15);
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
    const polish=Math.sin(t*2.8);
    a.head.rotation.x=.20;
    a.right.upper.rotation.x=-.63;
    a.right.upper.rotation.z=-.31;
    a.right.elbow.rotation.x=-.95;
    a.prop.rotation.x=1.58;
    a.left.upper.rotation.x=-.65+polish*.08;
    a.left.upper.rotation.z=.36;
    a.left.elbow.rotation.x=-.95+polish*.15;
   }else if(p.role==='pianist'){
    a.head.rotation.x=.14;
    a.left.upper.rotation.x=-.72+Math.sin(t*5.6)*.06;
    a.right.upper.rotation.x=-.72+Math.sin(t*6.3+1.2)*.07;
    a.left.elbow.rotation.x=-.65+Math.sin(t*8.1)*.10;
    a.right.elbow.rotation.x=-.65+Math.sin(t*7.4)*.10;
   }else if(p.role==='guest'||p.role==='patron'){
    const sip=Math.pow(.5+.5*Math.sin(t*.71+phase),7);
    a.right.upper.rotation.x=-.36-sip*.77;
    a.right.upper.rotation.z=-.30;
    a.right.elbow.rotation.x=-.58-sip*.56;
    a.prop.rotation.x=-(a.right.upper.rotation.x+a.right.elbow.rotation.x)+sip*.38;
    a.head.rotation.x=-sip*.12;
   }else if(p.role==='waiter'){
    // Present the tray with two supporting palms and keep the drinks upright.
    const present=Math.pow(.5+.5*Math.sin(t*.75+phase),4);
    a.torso.rotation.x=.06+present*.12;
    a.head.rotation.x=.10+present*.10;
    a.left.upper.rotation.x=a.right.upper.rotation.x=-.46-present*.15;
    a.left.upper.rotation.z=.22;
    a.right.upper.rotation.z=-.22;
    a.left.elbow.rotation.x=a.right.elbow.rotation.x=-1.05+present*.12;
    a.prop.rotation.x=-(a.right.upper.rotation.x+a.right.elbow.rotation.x+a.torso.rotation.x);
    a.prop.rotation.z=.22-a.torso.rotation.z;
   }else if(p.role==='cleaner'){
    const sweep=Math.sin(t*1.5+phase);
    a.torso.rotation.x=.10;
    a.torso.rotation.y=sweep*.16;
    a.head.rotation.x=.27;
    a.right.upper.rotation.x=-.36+sweep*.16;
    a.right.upper.rotation.z=-.29;
    a.right.elbow.rotation.x=-.55;
    a.left.upper.rotation.x=-.46+sweep*.12;
    a.left.upper.rotation.z=.36;
    a.left.elbow.rotation.x=-.78;
    a.prop.rotation.x=.90-sweep*.13;
    a.prop.rotation.z=.23;
   }else if(p.role==='musician'){
    const strum=Math.sin(t*7);
    a.torso.rotation.z=Math.sin(t*1.35+phase)*.045;
    a.head.rotation.x=.12;
    a.left.upper.rotation.x=-.63;
    a.left.upper.rotation.z=-.12;
    a.left.elbow.rotation.x=-.8+Math.sin(t*1.7)*.12;
    a.right.upper.rotation.x=-.46+strum*.13;
    a.right.upper.rotation.z=-.45;
    a.right.elbow.rotation.x=-.83+strum*.13;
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