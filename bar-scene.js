(() => {
window.PawBar=(()=>{
function create(T,scene,{low=false}={}){
const group=new T.Group();scene.add(group);
const box=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,12,10);
const materials=new Map();
function mesh(geo,color,x,y,z,a,b,c,at=group){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.65}));
 const m=new T.Mesh(geo,materials.get(color));m.position.set(x,y,z);m.scale.set(a,b,c);at.add(m);return m;
}
mesh(box,0x332724,0,1.4,-9,12,5,.2);
mesh(box,0x78543b,0,-.3,-7,9.6,1.1,.8);
mesh(box,0xc19660,0,.3,-6.9,9.8,.12,.96);
for(let j=0;j<3;j++){mesh(box,0x806242,0,1+j*.6,-8.7,8.4,.08,.3);for(let i=0;i<8;i++)mesh(box,[0x5aa58c,0xbc6c68,0xe5af60][j],-3.7+i,1.2+j*.6,-8.5,.16,.34,.16)}
const sign=document.createElement('canvas');sign.width=512;sign.height=150;const ctx=sign.getContext('2d');
if(ctx){ctx.textAlign='center';ctx.shadowBlur=17;ctx.shadowColor='#79ffd8';ctx.fillStyle='#b4ffe7';ctx.font='bold 74px sans-serif';ctx.fillText('PAW PARTY',256,87);ctx.shadowBlur=0;ctx.fillStyle='#ecc28d';ctx.font='24px sans-serif';ctx.fillText('NEON ANIMAL BAR',256,132);const texture=new T.CanvasTexture(sign);texture.colorSpace=T.SRGBColorSpace;const panel=new T.Mesh(new T.PlaneGeometry(4.8,1.4),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));panel.position.set(0,3.0,-8.82);group.add(panel)}
const npcs=[];
function npc(x,z,color,phase,walk=false){
const p=new T.Group();p.position.set(x,0,z);group.add(p);
mesh(ball,0x547c73,0,.5,0,.45,.65,.4,p);
const head=new T.Group();head.position.y=1.35;p.add(head);
mesh(ball,color,0,0,0,.50,.46,.42,head);
for(const sign of [-1,1]){mesh(ball,color,sign*.37,.43,0,.18,.22,.14,head);mesh(ball,0x182a25,sign*.18,.1,.38,.055,.065,.03,head)}
mesh(ball,0xf2c2a3,0,-.12,.38,.16,.12,.09,head);
npcs.push({p,head,x,phase,walk});
}
npc(-2.8,-6.1,0xefc69e,0);
npc(2.7,-5.8,0xe4aebc,2.1);
if(!low){npc(-4,-5.8,0xbab38b,4.2);npc(4,-7.5,0xc9b2ae,6.3,true);npc(.8,-7.5,0xdec6a9,8.4,true)}
const light=new T.PointLight(0x69e0cf,low?.45:1.1,11);light.position.set(-3,3,-7);group.add(light);
function update(t){const sec=t*.001;for(const n of npcs){n.head.rotation.y=Math.sin(sec+n.phase)*.12;n.head.rotation.z=Math.sin(sec*1.3+n.phase)*.04;if(n.walk)n.p.position.x=n.x+Math.sin(sec*.26+n.phase)*.7}}
function dispose(){scene.remove(group);box.dispose();ball.dispose();for(const m of materials.values())m.dispose()}
return {update,dispose,npcCount:npcs.length,low};
}
return {create};
})();
})();