(() => {
'use strict';
// Fully articulated low-poly anthropomorphic animals. No external GLB required.
window.PawCharacters=(()=>{
function create(T,scene,{low=false,positions=null,floorY=-1.02}={}){
 const materials=[];
 const mat=(hex,metal=0)=>{const m=new T.MeshStandardMaterial({color:hex,roughness:metal?.4:.76,metalness:metal});materials.push(m);return m};
 const geo={sphere:new T.SphereGeometry(1,low?12:18,low?10:14),box:new T.BoxGeometry(1,1,1),cone:new T.ConeGeometry(1,1,low?12:18),cyl:new T.CylinderGeometry(1,1,1,16)};
 function shape(parent,geometry,material,x,y,z,a,b,c){
  const m=new T.Mesh(geo[geometry],material);m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m;
 }
 function one(spec,rel){
  const root=new T.Group();root.position.set(spec.x,floorY,spec.z);root.lookAt(0,floorY,-.2);root.userData.seatRel=rel;scene.add(root);
  const fur=mat(spec.fur),muzzle=mat(spec.muzzle),eyes=mat(0x1c2927),white=mat(0xffffff);
  const sleeveMaterial=mat(0x527bc8),pantsMaterial=mat(0x354258),shirt=mat(0x527bc8),shoe=mat(0x252f34),chairMat=mat(0x764c33);
  const chair=new T.Group();chair.name='seat furniture';root.add(chair);
  // Individual chair: 4 legs, seat and raised back.
  shape(chair,'box',chairMat,0,.52,-.28,1.22,.14,.98);
  shape(chair,'box',chairMat,0,1.08,-.78,1.16,1.18,.14);
  for(const x of [-.48,.48])for(const z of [-.62,.04])shape(chair,'cyl',chairMat,x,.25,z,.075,.28,.075);
  // Seated legs: complete thighs, calves and feet.
  for(const sign of [-1,1]){
    shape(root,'sphere',pantsMaterial,sign*.31,.59,.29,.23,.23,.46);
    shape(root,'sphere',pantsMaterial,sign*.32,.29,.58,.17,.37,.18);
    shape(root,'sphere',shoe,sign*.32,.10,.76,.23,.11,.31);
  }
  shape(root,'sphere',pantsMaterial,0,.79,-.09,.55,.35,.34);
  const torsoPivot=new T.Group();torsoPivot.position.set(0,.83,-.12);root.add(torsoPivot);
  const torso=shape(torsoPivot,'sphere',shirt,0,.45,.04,.55,.62,.36);
  shape(torsoPivot,'sphere',shirt,0,.98,.04,.33,.15,.30);
  const head=new T.Group();head.position.set(0,1.35,.12);torsoPivot.add(head);
  const skull=shape(head,'sphere',fur,0,0,0,.57,.53,.48);
  for(const sign of [-1,1]){
    if(spec.species==='rabbit'){
      const ear=shape(head,'sphere',fur,sign*.31,.73,-.10,.17,.54,.17);ear.rotation.z=sign*-.12;
      shape(head,'sphere',muzzle,sign*.31,.73,.042,.085,.35,.045);
    }else if(spec.species==='dog'){
      const ear=shape(head,'sphere',fur,sign*.46,.34,-.06,.22,.40,.13);ear.rotation.z=sign*.54;
    }else{
      const ear=shape(head,spec.species==='cat'?'cone':'sphere',fur,sign*.40,.53,-.09,.24,.33,.20);ear.rotation.z=sign*-.24;
    }
    shape(head,'sphere',white,sign*.20,.09,.433,.12,.15,.065);
    shape(head,'sphere',eyes,sign*.20,.08,.497,.058,.084,.026);
    shape(head,'sphere',white,sign*.22,.12,.518,.018,.022,.009);
  }
  shape(head,'sphere',muzzle,0,-.17,.45,spec.species==='pig'?.37:.25,.21,.16);
  if(spec.species==='pig')for(const sign of [-1,1])shape(head,'sphere',eyes,sign*.11,-.16,.61,.048,.035,.018);
  else shape(head,'sphere',eyes,0,-.13,.6,.075,.06,.032);
  // Each arm has a shoulder and elbow pivot, two segments and a visible paw.
  function arm(sign){
    const shoulder=new T.Group();shoulder.position.set(sign*.52,1.01,.07);torsoPivot.add(shoulder);
    shape(shoulder,'sphere',sleeveMaterial,0,-.24,.02,.205,.32,.21);
    const elbow=new T.Group();elbow.position.set(0,-.47,.025);shoulder.add(elbow);
    shape(elbow,'sphere',sleeveMaterial,0,-.19,.04,.165,.27,.17);
    const hand=new T.Group();hand.position.set(0,-.40,.11);elbow.add(hand);
    shape(hand,'sphere',fur,0,0,0,.185,.14,.15);
    for(let k=0;k<3;k++)shape(hand,'sphere',fur,(k-1)*.09,-.08,.10,.053,.08,.10);
    shoulder.rotation.x=-.36;shoulder.rotation.z=-sign*.13;
    elbow.rotation.x=-.15;
    return {shoulder,elbow,hand};
  }
  const leftArm=arm(-1),rightArm=arm(1);
  const tail=new T.Group();tail.position.set(0,.75,-.42);root.add(tail);
  shape(tail,'sphere',fur,0,-.12,-.36,.15,.16,.48);
  const headWear=new T.Group();head.add(headWear);
  const bodyWear=new T.Group();root.add(bodyWear);
  const avatar={rel,root,head,torso,torsoPivot,leftArm,rightArm,headWear,bodyWear,sleeveMaterial,pantsMaterial,skinId:'gamer_hoodie',playStart:-1,reactUntil:0};
  window.PawCostumes?.apply(T,avatar,'gamer_hoodie');
  avatar.setSkin=id=>{if(avatar.skinId!==id)window.PawCostumes?.apply(T,avatar,id)};
  avatar.play=at=>{avatar.playStart=at};
  avatar.react=at=>{avatar.reactUntil=at+350};
  avatar.handWorld=()=>{root.updateWorldMatrix(true,true);const out=new T.Vector3();rightArm.hand.getWorldPosition(out);return out};
  avatar.update=now=>{
    const t=now*.001+rel*.7;
    const elapsed=now-avatar.playStart,active=elapsed>=0&&elapsed<850;
    const pulse=active?Math.sin(Math.PI*Math.min(1,elapsed/850)):0;
    const reach=active?Math.sin(Math.PI*Math.min(1,elapsed/700)):0;
    torsoPivot.rotation.x=pulse*.20+Math.sin(t*1.3)*.02;
    head.rotation.y=Math.sin(t*.83)*.095;
    head.rotation.x=-pulse*.10;
    head.rotation.z=now<avatar.reactUntil?Math.sin(now*.028)*.10:Math.sin(t*.65)*.015;
    leftArm.shoulder.rotation.x=-.36+Math.sin(t*1.25)*.035;
    rightArm.shoulder.rotation.x=-.36-reach*1.10;
    rightArm.elbow.rotation.x=-.15-reach*.36;
    rightArm.shoulder.rotation.z=-.13+reach*.13;
    tail.rotation.x=Math.sin(t*1.6)*.16;
  };
  return avatar;
 }
 const defaults=[
  {x:0,z:4.85,species:'cat',fur:0xe3ad78,muzzle:0xecc6a2},
  {x:-4.65,z:-.8,species:'dog',fur:0xc3a48c,muzzle:0xe5c4a0},
  {x:0,z:-4.25,species:'pig',fur:0xe9a4b0,muzzle:0xf1bfbe},
  {x:4.65,z:-.8,species:'rabbit',fur:0xc7bdad,muzzle:0xe4d9cd}
 ];
 const actors=(positions||defaults).map((p,i)=>one(p,i));
 function update(now){for(const a of actors)a.update(now)}
 function triggerPlay(rel,now){actors[rel]?.play(now)}
 function triggerReact(rel,now){actors[rel]?.react(now)}
 function setSkins(skins,ownSeat=0){
  for(let rel=0;rel<actors.length;rel++){
   const absolute=(rel+ownSeat)%4,id=skins[absolute]||'gamer_hoodie';
   actors[rel].setSkin(id);
  }
 }
 function handWorld(rel){return actors[rel]?.handWorld()||new T.Vector3()}
 function dispose(){for(const actor of actors)scene.remove(actor.root);for(const m of materials)m.dispose();for(const g of Object.values(geo))g.dispose()}
 return {actors,update,triggerPlay,triggerReact,setSkins,handWorld,dispose};
}
return {create};
})();
})();