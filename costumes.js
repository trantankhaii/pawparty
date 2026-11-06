(() => {
'use strict';
// Twenty distinct original procedural outfits; no copyrighted character models.
const entries=[
 ['gamer_hoodie',0x527bc8,'headphones'],['office_worker',0x667985,'tie'],
 ['bear_pajamas',0xddb68f,'sleep_cap'],['beach_holiday',0xe7b061,'straw_hat'],
 ['street_racer',0xd84e49,'racing_helmet'],['western_cowboy',0xb67842,'cowboy_hat'],
 ['street_fighter',0xaa4744,'boxing_wraps'],['forest_hunter',0x4f885d,'forest_hood'],
 ['pirate_captain',0x88513d,'tricorn_hat'],['fire_mage',0xd94938,'wizard_hat'],
 ['neon_guard',0x4e7fa9,'tech_visor'],['shadow_agent',0x292f3e,'sunglasses'],
 ['alchemist',0xb79555,'alchemy_goggles'],['space_pilot',0xc8e2e7,'space_helmet'],
 ['dark_noble',0x61446e,'high_collar'],['royal_knight',0xd4b55f,'knight_helmet'],
 ['hacker_neon',0x36d9c4,'visor'],['robot_gentleman',0x98b8c9,'top_hat'],
 ['hologram_idol',0xb783e8,'holo_crown'],['casino_boss',0x165d48,'gold_chain']
];
const styles=Object.fromEntries(entries.map(([id,color,accessory])=>[id,{id,color,accessory}]));
function apply(T,avatar,id){
 const spec=styles[id]||styles.gamer_hoodie;
 avatar.torso.material.color.setHex(spec.color);
 avatar.sleeveMaterial.color.setHex(spec.color);
 avatar.pantsMaterial.color.setHex(spec.id==='bear_pajamas'?spec.color:spec.id==='space_pilot'?0x879da3:0x303b43);
 const head=avatar.headWear,body=avatar.bodyWear;
 for(const group of [head,body]){
  for(const child of [...group.children]){group.remove(child);child.geometry?.dispose();child.material?.dispose();}
 }
 const color=(hex)=>new T.MeshStandardMaterial({color:hex,roughness:.45,metalness:spec.id==='robot_gentleman'?.7:.1});
 const box=(parent,c,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),color(c));m.position.set(x,y,z);parent.add(m);return m};
 const ball=(parent,c,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.SphereGeometry(1,12,10),color(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m};
 const cyl=(parent,c,x,y,z,top,bottom,height)=>{const m=new T.Mesh(new T.CylinderGeometry(top,bottom,height,18),color(c));m.position.set(x,y,z);parent.add(m);return m};
 const gold=0xd9bb69,silver=0xc1e6e6;
 switch(spec.accessory){
  case 'headphones':
   ball(head,0x161c26,-.51,.10,0,.12,.28,.17);ball(head,0x161c26,.51,.10,0,.12,.28,.17);
   box(head,gold,0,.43,0,.78,.10,.12);break;
  case 'tie':box(body,0xe0ccae,0,.86,.44,.17,.4,.04);box(body,0x992e43,0,.74,.48,.09,.28,.05);break;
  case 'sleep_cap':cyl(head,0xb98a79,-.1,.55,0,.10,.47,.65);ball(head,0xf6dfc5,-.1,.89,0,.16,.16,.16);break;
  case 'straw_hat':cyl(head,0xe4c783,0,.52,0,.61,.62,.10);cyl(head,0xbda55e,0,.7,0,.35,.39,.30);break;
  case 'cowboy_hat':cyl(head,0x6d4029,0,.50,0,.73,.72,.09);cyl(head,0x865335,0,.73,0,.37,.38,.36);break;
  case 'tricorn_hat':cyl(head,0x22293b,0,.55,0,.66,.55,.14);for(const sign of [-1,1]){const b=box(head,0x20283c,sign*.36,.72,0,.36,.32,.25);b.rotation.z=sign*.48}break;
  case 'racing_helmet':case 'space_helmet':case 'knight_helmet':
   ball(head,spec.accessory==='space_helmet'?0xd9e8ec:spec.accessory==='knight_helmet'?0x9da5a8:0xaa323b,0,.16,-.03,.57,.58,.47);
   box(head,spec.accessory==='knight_helmet'?0x31444e:0x1b3d4b,0,.12,.46,.67,.19,.04);break;
  case 'wizard_hat':case 'forest_hood':
   cyl(head,spec.accessory==='wizard_hat'?0x872d39:0x365c3d,0,.5,0,.54,.52,.10);
   const cone=new T.Mesh(new T.ConeGeometry(.35,.74,20),color(spec.accessory==='wizard_hat'?0xb33a3b:0x436c4d));cone.position.y=.91;head.add(cone);break;
  case 'sunglasses':case 'alchemy_goggles':case 'tech_visor':case 'visor':
   box(head,spec.accessory==='sunglasses'?0x111824:0x2acbbd,0,.11,.49,.83,.16,.07);
   if(spec.accessory==='alchemy_goggles'){for(const x of [-.19,.19])cyl(head,gold,x,.13,.49,.17,.17,.07)}break;
  case 'high_collar':
   box(body,0x381c48,0,1.47,-.05,.94,.48,.30);box(body,gold,0,.94,.48,.15,.3,.05);break;
  case 'boxing_wraps':
   box(body,0xf1e0ca,-.55,.76,.29,.23,.15,.15);box(body,0xf1e0ca,.55,.76,.29,.23,.15,.15);break;
  case 'top_hat':cyl(head,0x283e47,0,.53,0,.62,.62,.12);cyl(head,0x283e47,0,.88,0,.32,.32,.57);cyl(head,gold,0,.67,0,.34,.34,.07);break;
  case 'holo_crown':
   for(const x of [-.34,0,.34])ball(head,0x9adcf2,x,.62,.04,.13,.24,.12);break;
  case 'gold_chain':
   ball(body,gold,0,1.04,.49,.18,.18,.045);box(body,gold,0,.86,.50,.12,.22,.05);break;
 }
 // Small rank-independent jacket details make costumes readable while seated.
 if(['hacker_neon','neon_guard','fire_mage','casino_boss','dark_noble'].includes(spec.id)){
  box(body,gold,-.35,1.13,.49,.09,.40,.05);
  box(body,gold,.35,1.13,.49,.09,.40,.05);
 }
 avatar.skinId=spec.id;
 return spec;
}
window.PawCostumes={styles,apply};
})();