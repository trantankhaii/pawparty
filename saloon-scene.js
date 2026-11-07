/* Paw Party v9.3 — THE COPPER PAW SALOON.
   Fully enclosed, warm-lit procedural Western bar, outside the playable table area. */
(() => {
'use strict';
window.PawSaloon=(()=>{
function create(T,scene,{low=false,maxHD=false}={}){
 const root=new T.Group();root.name='The Copper Paw Saloon';scene.add(root);
 const geos={
  box:new T.BoxGeometry(1,1,1),
  cyl:new T.CylinderGeometry(1,1,1,low?12:20),
  ball:new T.SphereGeometry(1,low?10:16,low?8:12),
  torus:new T.TorusGeometry(1,.12,low?6:8,low?16:24),
  plane:new T.PlaneGeometry(1,1)
 };
 const materials=new Map(),customGeos=[],textures=[];
 const palette={
  oak:0x70482b,plank:0x5d3924,dark:0x30201a,mahogany:0x44251f,
  brass:0xc99c4e,gold:0xf4c979,glass:0x8fd1c1,cream:0xe6cc99,
  iron:0x353b3d,rust:0x80503a,brick:0x6b3d32,flame:0xff9d35
 };
 function mat(color,opts={}){
  const key=[color,opts.emissive||0,opts.transparent?1:0,opts.opacity||1,opts.metalness||0].join(':');
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({
    color,roughness:opts.metalness?.36:.78,metalness:opts.metalness||0,
    emissive:opts.emissive||0,emissiveIntensity:opts.emissive?.60:0,
    transparent:!!opts.transparent,opacity:opts.opacity??1,
    depthWrite:!opts.transparent,side:T.DoubleSide
  }));
  return materials.get(key);
 }
 function mesh(type,color,x,y,z,sx,sy,sz,parent=root,opts={}){
  const m=new T.Mesh(geos[type],mat(color,opts));
  m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
 }
 function cylinder(color,x,y,z,radius,height,parent=root,opts={}){
  return mesh('cyl',color,x,y,z,radius,height,radius,parent,opts);
 }
 function beam(x,y,z,w,h,d,color=palette.oak){return mesh('box',color,x,y,z,w,h,d)}
 const lights=[],extraMaterials=[];
 // In-room wooden floor; instance-count does not multiply draw calls.
 const floorGeo=new T.BoxGeometry(.99,.07,.99);customGeos.push(floorGeo);
 const count=low?18:24,inst=new T.InstancedMesh(floorGeo,mat(0xffffff),count*count);
 const obj=new T.Object3D(),floorColors=[0x644027,0x754c30,0x694029,0x573523,0x825736];
 const clr=new T.Color();
 for(let x=0;x<count;x++)for(let z=0;z<count;z++){
  const idx=x*count+z;
  obj.position.set((x-count/2+.5)*(24/count),-1.095, (z-count/2+.5)*(25/count)-2.3);
  obj.scale.set((24/count)*.994,1,(25/count)*.985);
  obj.updateMatrix();inst.setMatrixAt(idx,obj.matrix);
  clr.setHex(floorColors[(x*13+z*7)%floorColors.length]);inst.setColorAt(idx,clr);
 }
 inst.instanceMatrix.needsUpdate=true;root.add(inst);
 // Four walls and visible ceiling: the whole scene is indoors, not a green void.
 beam(0,2.2,-14.9,25.2,7.0,.42,palette.mahogany);
 beam(-12.35,2.2,-2.5,.42,7.0,25,palette.mahogany);
 beam(12.35,2.2,-2.5,.42,7.0,25,palette.mahogany);
 beam(0,5.82,-3,25.1,.30,25,palette.dark);
 // Exposed wood pillars and rafters.
 for(const x of [-11.8,-7.3,-2.45,2.45,7.3,11.8]){
  beam(x,2.25,-14.58,.28,7.0,.35,palette.oak);
  beam(x,5.45,-3,.30,.38,25,palette.oak);
 }
 for(const z of [-13.6,-9.15,-4.65,-.1,4.55]){
  beam(0,5.44,z,25.4,.42,.32,palette.oak);
  beam(-12.02,2.55,z,.45,5.8,.4,palette.oak);
  beam(12.02,2.55,z,.45,5.8,.4,palette.oak);
 }
 for(let y=-.7;y<5.5;y+=.73){
  beam(0,y,-14.61,24.6,.065,.055,0x8a5734);
  beam(-12.08,y,-3,.065,.055,24.2,0x7e5030);
  beam(12.08,y,-3,.065,.055,24.2,0x7e5030);
 }
 // Painted wainscoting and long brass foot rail.
 for(const x of [-12.05,12.05])beam(x,-.40,-3,.13,1.3,23.4,0x37251e);
 beam(0,-.45,-14.48,24.1,1.35,.19,0x3b261c);
 // Backlit windows and shutters: two on rear wall, two at the sides.
 for(const x of [-8.7,8.7]){
  beam(x,2.64,-14.31,2.38,2.75,.15,0x332720);
  const glass=mesh('plane',0x799f9e,x,2.67,-14.20,2.08,2.42,1,root,{emissive:0x182e41});
  const cross=beam(x,2.65,-14.12,.085,2.53,.12,palette.oak);
  beam(x,2.65,-14.11,2.13,.08,.11,palette.oak);
  for(const sign of [-1,1]){
   const shutter=beam(x+sign*1.29,2.66,-14.12,.55,2.60,.13,0x654126);
   for(let y=1.75;y<3.7;y+=.22)beam(x+sign*1.29,y,-14.02,.49,.025,.05,0x9b6a42);
  }
 }
 // Rustic wood bar, countertops and shelves with thousands of tiny details instanced.
 beam(0,-.17,-9.65,9.8,1.70,1.20,0x55321f);
 beam(0,.72,-9.57,10.6,.19,1.45,0xa36b39);
 beam(0,.83,-9.57,10.58,.045,1.48,0xc68b51);
 for(let x=-4.7;x<=4.8;x+=.84){
  beam(x,-.13,-9.01,.068,1.50,.04,0x845331);
 }
 beam(0,-.74,-8.83,10.2,.12,.08,palette.brass);
 for(const y of [1.36,2.45,3.54]){
  beam(0,y,-13.92,10.1,.13,.64,0x955f37);
  beam(0,y+.14,-13.66,9.82,.035,.10,0xdeb36c);
 }
 // Bottles grouped by material, using instancing to reduce GPU draw calls.
 const bottleGeo=new T.CylinderGeometry(.105,.15,.51,low?8:12),neckGeo=new T.CylinderGeometry(.045,.045,.13,10);
 customGeos.push(bottleGeo,neckGeo);
 const bottleColors=[0x438e77,0x9a603e,0x63849e,0x946a7c,0x9b883c];
 for(let colorIndex=0;colorIndex<5;colorIndex++){
  const positions=[];
  const n=low?30:80;
  for(let k=0;k<n;k++){
   const row=Math.floor(k/(low?10:20)),col=k%(low?10:20);
   if((k+colorIndex)%5===0)continue;
   positions.push({x:-4.55+col*(low?.94:.48)+colorIndex*.04,y:1.72+row*1.08,z:-13.43-(k%3)*.012});
  }
  const bt=new T.InstancedMesh(bottleGeo,mat(bottleColors[colorIndex],{metalness:.15}),positions.length);
  const neck=new T.InstancedMesh(neckGeo,mat(0xe4d5a2),positions.length);
  positions.forEach((p,j)=>{
   obj.position.set(p.x,p.y,p.z);obj.scale.set(.78+((j+colorIndex)%3)*.11,1,1);
   obj.updateMatrix();bt.setMatrixAt(j,obj.matrix);
   obj.position.set(p.x,p.y+.305,p.z);obj.scale.set(1,1,1);obj.updateMatrix();neck.setMatrixAt(j,obj.matrix);
  });
  bt.instanceMatrix.needsUpdate=true;neck.instanceMatrix.needsUpdate=true;root.add(bt,neck);
 }
 // Mirrors in the back bar and brass trims.
 beam(0,2.65,-14.21,3.8,2.8,.09,palette.brass);
 mesh('plane',0x6a6b5f,0,2.65,-14.12,3.55,2.53,1,root,{metalness:.65});
 for(const x of [-5.05,5.05])beam(x,2.55,-14.12,.15,4.0,.3,palette.brass);
 // Bar taps, glasses, trays, napkins, and stools.
 for(const x of [-3.9,-2.5,-.8,1.1,2.7,4.1]){
  const cup=cylinder(0x8ebbbb,x,.98,-9.24,.105,.22,root,{metalness:.25});
  cylinder(0xe8cf98,x,1.12,-9.24,.11,.035);
 }
 for(const x of [-4.0,-2.2,0,2.2,4.0]){
  cylinder(0x8a603b,x,-.63,-7.78,.35,.12);
  cylinder(0x473727,x,-1.0,-7.78,.08,.56);
  cylinder(0x61462d,x,-1.28,-7.78,.27,.045);
 }
 // Shelving around the guest lounge, framed wanted posters and western artifacts.
 function framePicture(title,sub,x,y,z,w,h){
  const c=document.createElement('canvas');c.width=512;c.height=360;
  const ctx=c.getContext('2d');if(!ctx)return;
  ctx.fillStyle='#e2c697';ctx.fillRect(0,0,512,360);
  ctx.fillStyle='#5b3829';ctx.fillRect(18,18,476,324);
  ctx.fillStyle='#e9d4aa';ctx.fillRect(27,27,458,306);
  ctx.textAlign='center';ctx.fillStyle='#593a2b';
  ctx.font='bold 63px Georgia,serif';ctx.fillText(title,256,92);
  ctx.font='bold 22px Georgia,serif';ctx.fillText(sub,256,312);
  // Recognizable stylized bandit face silhouette; this is original artwork.
  ctx.fillStyle='#67452c';ctx.fillRect(187,159,138,95);
  ctx.beginPath();ctx.ellipse(256,180,73,58,0,0,Math.PI*2);ctx.fill();
  ctx.fillRect(142,137,228,17);ctx.fillRect(190,103,132,45);
  ctx.fillStyle='#efdfbb';ctx.beginPath();ctx.arc(229,184,8,0,Math.PI*2);ctx.arc(281,184,8,0,Math.PI*2);ctx.fill();
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);
  const g=new T.PlaneGeometry(w,h);customGeos.push(g);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}));
  extraMaterials.push(m.material);m.position.set(x,y,z);root.add(m);
  return m;
 }
 framePicture('WANTED','REWARD 500 GOLD',-10.0,2.5,-14.14,1.55,1.13);
 framePicture('NO CHEATING','CARDS · COWBOYS · CHAOS',10.0,2.6,-14.12,1.72,1.17);
 // Elaborate, internally lit carved saloon crest.
 const sign=document.createElement('canvas');sign.width=1024;sign.height=300;
 const cx=sign.getContext('2d');
 if(cx){
  cx.fillStyle='#38251d';cx.fillRect(0,0,1024,300);
  cx.strokeStyle='#c79749';cx.lineWidth=23;cx.strokeRect(13,13,998,274);
  cx.strokeStyle='#e8c776';cx.lineWidth=4;cx.strokeRect(33,31,958,238);
  cx.textAlign='center';cx.shadowBlur=16;cx.shadowColor='#ff9e44';
  cx.fillStyle='#f7d79a';cx.font='bold 101px Georgia,serif';
  cx.fillText('COPPER PAW',512,153);
  cx.fillStyle='#e5a865';cx.font='bold 55px Georgia,serif';
  cx.fillText('✦  S A L O O N  ✦',512,233);
  cx.shadowBlur=0;
  const tx=new T.CanvasTexture(sign);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);
  const g=new T.PlaneGeometry(6.35,1.87);customGeos.push(g);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}));
  extraMaterials.push(m.material);m.position.set(0,4.25,-14.0);root.add(m);
 }
 // Lanterns hang on chains from beams. Lights flicker at different rhythms.
 const lightProps=[];
 for(const [x,z] of [[-4.4,-6.1],[4.4,-6.1],[-9.4,-10.7],[9.4,-10.7],[-2.1,-11.6],[2.1,-11.6]]){
  mesh('cyl',0x333334,x,4.7,z,.022,.94,.022);
  const metal=mesh('box',0x65452c,x,4.05,z,.56,.64,.56);
  for(const side of [-1,1]){
   mesh('box',0xb2894b,x+side*.28,4.05,z,.055,.70,.57);
   mesh('box',0xb2894b,x,4.05,z+side*.28,.57,.70,.055);
  }
  mesh('ball',0xffd796,x,4.05,z,.20,.22,.20,root,{emissive:0xe18c2c});
  mesh('cyl',0x59402d,x,3.69,z,.34,.07,.34);
  if(!low){
   const glow=new T.PointLight(0xffb764,.9,7,2);glow.position.set(x,3.85,z);root.add(glow);
   lightProps.push(glow);
  }
 }
 // Saloon double swinging entrance doors and overhead sign at the far left.
 beam(-10.3,2.6,-7.3,2.35,4.9,.24,0x2c211e);
 for(const side of [-1,1]){
  const door=beam(-10.3+side*.61,1.74,-7.0,1.02,2.75,.11,0x935d35);
  door.rotation.y=side*.22;
  for(const y of [1.1,1.8,2.5])beam(-10.3+side*.61,y,-6.91,.85,.085,.06,0xbc8a4d);
 }
 // A detailed upright piano, keys and pedals.
 beam(-9.0,.23,-9.0,2.55,2.45,.80,0x38251e);
 beam(-9.0,.86,-8.43,2.32,.23,.78,0x553b2a);
 beam(-9.0,1.38,-9.21,2.50,1.45,.12,0x5a3c28);
 if(!low){
  for(let i=0;i<21;i++){
   beam(-10.05+i*.103,1.03,-8.06,.085,.055,.42,0xe5ddc4);
   if(i%7!==0)beam(-10.01+i*.103,1.09,-8.25,.052,.085,.25,0x1c211e);
  }
 }
 for(const x of [-9.4,-8.8,-8.3])beam(x,-.72,-8.22,.16,.32,.37,palette.brass);
 // Six wood barrels, rope, poker side tables and wagon wheels.
 function barrel(x,z,scale=1){
  cylinder(0x87532f,x,-.51,z,.52*scale,1.03*scale);
  for(const dy of [-.3,.1,.48])cylinder(0x45423b,x,-.51+dy*scale,z,.55*scale,.06*scale);
  cylinder(0x70482e,x,.04*scale,z,.50*scale,.045*scale);
 }
 for(const [x,z] of [[-10.5,-6.0],[-10.3,-5.0],[10.7,-6.0],[10.2,-5.0],[9.4,-12],[-9.6,-12]])barrel(x,z,.75);
 function sideTable(x,z){
  cylinder(0x9a663e,x,-.05,z,.73,.115);
  cylinder(0x523a29,x,-.60,z,.12,.97);
  cylinder(0x654b32,x,-1.03,z,.45,.09);
  for(const dx of [-.37,.37]){
   cylinder(0x9ed1c2,x+dx,.11,z,.115,.23,root,{metalness:.18});
   mesh('torus',0xccbd8e,x+dx+.13,.17,z,.08,.06,.08);
  }
  mesh('ball',0xe0b86a,x,.18,z+.17,.12,.08,.11);
 }
 sideTable(-7.35,-5.8);sideTable(8.1,-5.5);
 if(!low){sideTable(-7.2,-10.7);sideTable(7.7,-11.8);}
 // Brass-rimmed wagon wheels hung on both side walls.
 for(const x of [-11.94,11.94]){
  for(const z of [-6.4,-10.7]){
   const wheel=mesh('torus',0xa57543,x,1.99,z,.73,.73,.73);
   wheel.rotation.y=Math.PI/2;
   for(let a=0;a<8;a++){
    const theta=a*Math.PI/4;
    const spoke=beam(x,1.99+Math.sin(theta)*.36,z+Math.cos(theta)*.36,.055,.055,1.37,0x8d5e3a);
    spoke.rotation.x=-theta;
   }
  }
 }
 // Realistic glow of a side fireplace; keep it away from the play area.
 beam(9.6,.0,-12.8,3.45,2.35,1.07,0x6d4031);
 beam(9.6,1.24,-12.45,3.9,.21,1.15,0x8c6543);
 beam(9.6,-.10,-12.12,2.30,1.35,.12,0x191a17);
 for(let i=0;i<5;i++){
  const flame=mesh('ball',[0xff9a30,0xe9c053,0xf47d3a][i%3],9.0+i*.3,-.33+(i%2)*.18,-12.0,.12,.25+(i%3)*.05,.11,root,{emissive:0x9f410b});
  flame.userData.flame=true;
 }
 const fireLight=new T.PointLight(0xff9342,1.2,6,2);
 fireLight.position.set(9.6,.15,-11.6);root.add(fireLight);
 // Tiny motes drifting in amber beams. Points are efficient even on mobile.
 const dustCount=low?0:36;
 let dust=null;
 if(dustCount){
  const points=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){
   points[i*3]=-10+((i*73)%201)/10;
   points[i*3+1]=.6+((i*37)%43)/10;
   points[i*3+2]=-13+((i*47)%96)/10;
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(points,3));
  customGeos.push(geometry);
  const pointsMaterial=new T.PointsMaterial({color:0xffdfb3,size:.055,transparent:true,opacity:.45,depthWrite:false});
  extraMaterials.push(pointsMaterial);
  dust=new T.Points(geometry,pointsMaterial);root.add(dust);
 }
 const npc=window.PawSaloonNPCs?.create(T,root,{low,maxHD});
 if(maxHD){
  inst.receiveShadow=true;
  root.traverse(mesh=>{
   if(mesh.isMesh&&mesh.material?.isMeshStandardMaterial&&!mesh.isInstancedMesh){
    mesh.receiveShadow=true;
    if(mesh.geometry!==floorGeo)mesh.castShadow=true;
   }
  });
 }
 function update(ms){
  npc?.update(ms);
  const t=ms*.001;
  for(let i=0;i<lightProps.length;i++)lightProps[i].intensity=.82+Math.sin(t*.73+i*2.7)*.09;
  fireLight.intensity=1.12+Math.sin(t*7.1)*.22+Math.sin(t*4.2)*.1;
  if(dust){
   dust.position.x=Math.sin(t*.13)*.06;
   dust.position.y=Math.sin(t*.28)*.11;
  }
 }
 function dispose(){
  npc?.dispose();scene.remove(root);
  for(const m of materials.values())m.dispose();
  for(const m of extraMaterials)m.dispose();
  for(const geo of Object.values(geos))geo.dispose();
  for(const geo of customGeos)geo.dispose();
  for(const tx of textures)tx.dispose();
 }
 return {update,dispose,npcCount:npc?.count||0,low};
}
return {create};
})();
})();