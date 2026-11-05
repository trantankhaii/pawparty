/* First-person scene. Game state remains owned by app.js. */
window.PawScene = (() => {
  let api, boot, pendingSelected=[], pendingCards=[], actionUntil=0;
  async function init(host) {
    if (api) return api;
    if (boot) return boot;
    boot = build(host).catch(error=>{boot=null;throw error});
    return boot;
  }
  async function build(host) {
    const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
    const scene=new T.Scene();scene.background=new T.Color(0x132920);scene.fog=new T.Fog(0x132920,12,28);
    const camera=new T.PerspectiveCamera(66,1,.05,50);
    camera.position.set(0,2.35,5.1);camera.lookAt(0,.85,-2);
    const baseCamera=camera.position.clone(),baseRotation=camera.rotation.clone();
    const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.outputColorSpace=T.SRGBColorSpace;host.replaceChildren(renderer.domElement);
    scene.add(new T.HemisphereLight(0xfff4d6,0x234b3c,2.5));
    const light=new T.DirectionalLight(0xffddaa,3);light.position.set(2,7,4);scene.add(light);
    const mesh=(geometry,color,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.55}));m.position.set(x,y,z);parent.add(m);return m};
    const ball=(color,parent,x,y,z,sx,sy=sx,sz=sx)=>{const m=mesh(new T.SphereGeometry(1,20,14),color,parent,x,y,z);m.scale.set(sx,sy,sz);return m};
    const box=(color,parent,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),color,parent,x,y,z);
    const table=mesh(new T.CylinderGeometry(4.4,4.4,.28,80),0x845b38,scene,0,-.2,-.2);table.scale.z=.8;
    const felt=mesh(new T.CylinderGeometry(4.18,4.18,.06,80),0x286b52,scene,0,-.03,-.2);felt.scale.z=.8;
    const rim=mesh(new T.TorusGeometry(4.24,.065,10,80),0xc4a566,scene,0,0,-.2);rim.rotation.x=Math.PI/2;rim.scale.y=.8;
    box(0x21362a,scene,0,-1.2,0,40,.2,40);
    const animals=[];
    [[-3.35,-1.2,0xe7b579],[0,-3.5,0xf0a3b0],[3.35,-1.2,0xc4b09b]].forEach(([x,z,color],i)=>{
      const g=new T.Group();g.position.set(x,0,z);g.lookAt(0,0,4);scene.add(g);
      ball([0x7d9bb5,0xb77872,0x96a46b][i],g,0,.45,0,.65,.8,.5);
      const head=new T.Group();head.position.y=1.45;g.add(head);
      ball(color,head,0,0,0,.66,.64,.58);
      [-1,1].forEach(sign=>{const ear=mesh(new T.ConeGeometry(.22,.55,16),color,head,sign*.43,.59,0);ear.rotation.z=sign*-.35;ball(0x202923,head,sign*.23,.05,.52,.075);ball(0xffffff,head,sign*.23-.02,.075,.58,.021)});
      ball(i===1?0xe37b98:0xf5d5ae,head,0,-.2,.5,.29,.19,.16);
      ball(0x273026,head,0,-.12,.66,.075,.06,.04);
      [-1,1].forEach(sign=>ball(color,g,sign*.7,.25,.45,.2,.2,.27));
      for(let k=0;k<5;k++){const c=box(0x493c83,g,(k-2)*.15,.55,.65,.28,.42,.02);c.rotation.z=(2-k)*.09;}
      animals.push({g,head});
    });
    // Attach hands to the camera so they remain in the player's field of view.
    scene.add(camera);const rig=new T.Group();camera.add(rig);
    function hand(sign){const g=new T.Group();g.position.set(sign*.39,-.43,-1.22);rig.add(g);
      const sleeve=box(0x577d67,g,sign*.07,-.32,.08,.32,.55,.34);sleeve.rotation.z=sign*-.22;
      ball(0xf0c396,g,0,0,0,.19,.23,.1);
      for(let n=0;n<4;n++){const finger=ball(0xf2cba3,g,sign*(n-1.5)*.065,.10,-.11,.042,.14,.045);finger.rotation.z=sign*-.13;ball(0xe9b88d,g,sign*(n-1.5)*.065,.18,-.08,.043,.06,.045)}
      const thumb=ball(0xf4cba0,g,-sign*.13,.06,.04,.07,.14,.06);thumb.rotation.z=sign*-.7;
      return {g,base:g.position.clone()};}
    const left=hand(-1),right=hand(1);
    const fan=new T.Group();fan.position.set(0,-.29,-1.3);rig.add(fan);
    const cardMaterials=new Map();
    function material(id){if(cardMaterials.has(id))return cardMaterials.get(id);const c=document.createElement('canvas');c.width=192;c.height=272;const ctx=c.getContext('2d');ctx.fillStyle='#fff9e7';ctx.fillRect(0,0,192,272);ctx.strokeStyle='#d5cbb6';ctx.lineWidth=6;ctx.strokeRect(4,4,184,264);const rank=['3','4','5','6','7','8','9','10','J','Q','K','A','2'][Math.floor(id/4)],suit=['♠','♣','♦','♥'][id%4];ctx.fillStyle=id%4>1?'#c84757':'#203a30';ctx.font='bold 44px sans-serif';ctx.fillText(rank,15,50);ctx.font='40px serif';ctx.fillText(suit,15,94);ctx.font='90px serif';ctx.textAlign='center';ctx.fillText(suit,96,183);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const m=new T.MeshStandardMaterial({map:texture,side:T.DoubleSide});cardMaterials.set(id,m);return m;}
    const cardGeo=new T.PlaneGeometry(.28,.4);
    let cardKey="";function sync(cards,selected=[]){const key=cards.join()+"|"+selected.join();if(key===cardKey)return;cardKey=key;fan.clear();cards.forEach((id,i)=>{const c=new T.Mesh(cardGeo,material(id));const t=(i-(cards.length-1)/2)*.105;c.position.set(Math.sin(t)*.55,-Math.abs(t)*.07+(selected.includes(id)?.07:0),i*.002);c.rotation.z=-t*.65;fan.add(c)});}
    const propCard=new T.Mesh(cardGeo,material(47));rig.add(propCard);propCard.visible=false;
    const glove=new T.Group();right.g.add(glove);ball(0xf19c48,glove,0,.1,-.18,.26,.24,.25);box(0xf5de9a,glove,0,-.1,-.1,.3,.12,.2);glove.visible=false;
    const gun=new T.Group();right.g.add(gun);box(0x5bc5da,gun,0,.18,-.24,.15,.18,.48);box(0xf2c356,gun,0,.07,-.08,.13,.24,.14);ball(0xf099bc,gun,0,.34,-.19,.12,.12,.2);gun.visible=false;
    const drops=Array.from({length:28},()=>{let d=ball(0x73d8f4,scene,0,0,0,.035);d.visible=false;return d});
    const stars=Array.from({length:8},()=>{let d=mesh(new T.OctahedronGeometry(.1),0xffdf6a,scene);d.visible=false;return d});
    let animation=null;
    function act(kind,target=1){const start=performance.now();animation={kind,target,start,duration:kind==='peek'?1900:1500};actionUntil=start+animation.duration;}
    function frame(now){if(document.querySelector('#game').hidden)return;
      const breath=Math.sin(now*.0018)*.012;
      left.g.position.copy(left.base);right.g.position.copy(right.base);left.g.rotation.set(0,0,0);right.g.rotation.set(0,0,0);
      left.g.position.y+=breath;right.g.position.y+=breath;fan.position.set(0,-.29+breath,-1.3);fan.rotation.set(0,0,0);
      camera.position.copy(baseCamera);camera.rotation.copy(baseRotation);
      animals.forEach(({g,head},i)=>{g.rotation.z=Math.sin(now*.0015+i)*.025;head.rotation.set(0,Math.sin(now*.001+i)*.06,0)});
      propCard.visible=false;glove.visible=false;gun.visible=false;drops.forEach(d=>d.visible=false);stars.forEach(d=>d.visible=false);
      if(animation){const p=Math.min(1,(now-animation.start)/animation.duration),pulse=Math.sin(Math.PI*p),kind=animation.kind;const targetIndex=Math.max(0,Math.min(2,animation.target-1)),victim=animals[targetIndex],aim=victim.g.position;
        if(kind==='peek'){camera.position.x+=pulse*aim.x*.18;camera.position.y+=pulse*.18;camera.rotation.z=pulse*.08;left.g.position.y+=pulse*.27;left.g.rotation.z=-pulse*.4;fan.position.y-=pulse*.18;victim.head.rotation.y=pulse*.3;}
        if(kind==='swap'||kind==='drop'||kind==='play'){propCard.visible=true;propCard.position.copy(right.g.position);propCard.position.y+=.18;propCard.position.z-=.2;propCard.rotation.set(0,pulse*.6,-pulse*.3);right.g.position.x+=pulse*(kind==='swap'?aim.x*.22:-.35);right.g.position.z-=pulse*(kind==='drop'?0:1.4);right.g.position.y+=pulse*(kind==='drop'?-.8:.3);propCard.position.copy(right.g.position).add(new T.Vector3(0,.18,-.2));fan.rotation.z=pulse*.06;}
        if(kind==='punch'){glove.visible=true;right.g.position.x+=pulse*aim.x*.18;right.g.position.z-=pulse*1.8;right.g.position.y+=pulse*.6;right.g.rotation.x=-pulse*.4;victim.head.rotation.z=pulse*.35;}
        if(kind==='water'||kind==='report'){gun.visible=true;right.g.position.y+=pulse*.3;right.g.rotation.y=-pulse*aim.x*.18;const origin=new T.Vector3();gun.getWorldPosition(origin);drops.forEach((d,i)=>{const t=(p*3+i/28)%1;d.visible=p>.12&&p<.9;d.position.lerpVectors(origin,new T.Vector3(aim.x,1.5,aim.z),t);d.position.y+=Math.sin(t*Math.PI)*.35;d.position.x+=Math.sin(i*17)*.08;});victim.head.rotation.z=Math.sin(p*40)*pulse*.12;}
        if(kind==='react')victim.head.rotation.z=Math.sin(p*20)*pulse*.15;if(['punch','water','report','react'].includes(kind)&&p>.4){stars.forEach((s,i)=>{s.visible=true;const theta=now*.008+i*Math.PI/4;s.position.set(aim.x+Math.cos(theta)*.7,2+Math.sin(theta)*.25,aim.z+.1);s.rotation.y=theta});}
        if(p>=1)animation=null;
      }
      renderer.render(scene,camera);
    }
    new ResizeObserver(()=>{const {width,height}=host.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height);camera.aspect=width/height;rig.scale.setScalar(Math.min(1,camera.aspect/1.25));rig.position.y=camera.aspect<1?-.02:0;camera.updateProjectionMatrix()}).observe(host);
    renderer.setAnimationLoop(frame);api={sync,act};sync(pendingCards,pendingSelected);return api;
  }
  return {init,sync(cards,selected=[]){pendingCards=[...cards];pendingSelected=[...selected];api?.sync(cards,selected)},act(kind,target=1){api?.act(kind,target)},busy(){return performance.now()<actionUntil}};
})();


