/* First-person scene. Game state remains owned by app.js. */
window.PawScene = (() => {
  let api, boot, pendingSelected=[], pendingCards=[], pendingTable=[], pendingHandler=null,pendingTarget=null, pendingSeat=0,pendingSkins=[],pendingHighlight=null,pendingPickableSeats=null,actionUntil=0;
  async function init(host) {
    if (api) return api;
    if (boot) return boot;
    boot = build(host).catch(error=>{boot=null;throw error});
    return boot;
  }
  async function build(host) {
    const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
    const scene=new T.Scene();scene.background=new T.Color(0x2a1c15);scene.fog=new T.Fog(0x2a1c15,17,35);
    const camera=new T.PerspectiveCamera(51,1,.05,50);
    camera.position.set(0,3.55,5.12);camera.lookAt(0,.04,-.3);
    const baseCamera=camera.position.clone(),baseRotation=camera.rotation.clone();
    const quality=window.PawUI?.quality||'auto';const maxHD=quality==='max';const preferLow=quality==='low'||(quality==='auto'&&matchMedia('(max-width:700px)').matches);const renderer=new T.WebGLRenderer({antialias:!preferLow});renderer.setPixelRatio(Math.min(devicePixelRatio,preferLow?1:quality==='high'?2:1.6));
    renderer.outputColorSpace=T.SRGBColorSpace;
    if(maxHD){
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.1;
      host.closest('#game')?.classList.add('max-hd');
    }host.replaceChildren(renderer.domElement);
    scene.add(new T.HemisphereLight(0xffebc5,0x3d2b26,1.7));
    const light=new T.DirectionalLight(0xffdba7,2.5);light.position.set(2,7,4);scene.add(light);
    if(maxHD){
      light.castShadow=true;
      const shadowSize=Math.min(4096,renderer.capabilities.maxTextureSize);
      light.shadow.mapSize.set(shadowSize,shadowSize);
      Object.assign(light.shadow.camera,{left:-11,right:11,top:9,bottom:-9,near:.5,far:30});
      light.shadow.normalBias=.025;
      light.shadow.bias=-.00015;
      light.shadow.camera.updateProjectionMatrix();
    }
    const mesh=(geometry,color,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.55}));m.position.set(x,y,z);parent.add(m);return m};
    const ball=(color,parent,x,y,z,sx,sy=sx,sz=sx)=>{const m=mesh(new T.SphereGeometry(1,20,14),color,parent,x,y,z);m.scale.set(sx,sy,sz);return m};
    const box=(color,parent,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),color,parent,x,y,z);
    const table=mesh(new T.CylinderGeometry(4.4,4.4,.28,80),0x845b38,scene,0,-.2,-.2);table.scale.z=.8;
    const felt=mesh(new T.CylinderGeometry(4.18,4.18,.06,80),0x286b52,scene,0,-.03,-.2);felt.scale.z=.8;
    const rim=mesh(new T.TorusGeometry(4.24,.065,10,80),0xc4a566,scene,0,0,-.2);rim.rotation.x=Math.PI/2;rim.scale.y=.8;
    box(0x21362a,scene,0,-1.2,0,40,.2,40);
    // Rigged, seated anthropomorphic characters replace placeholder floating heads.
    const characters=window.PawCharacters?.create(T,scene,{low:preferLow});
    const animals=characters?.actors.slice(1).map(a=>({g:a.root,head:a.head}))||[];
    let mySeat=pendingSeat;
    characters?.setSkins(pendingSkins,mySeat);
    // Attach hands to the camera so they remain in the player's field of view.
    scene.add(camera);const rig=new T.Group();camera.add(rig);
    function hand(sign){const g=new T.Group();g.position.set(sign*1.88,-.84,-1.85);rig.add(g);
      const sleeve=box(0x577d67,g,sign*.07,-.32,.08,.32,.55,.34);sleeve.rotation.z=sign*-.22;
      ball(0xf0c396,g,0,0,0,.19,.23,.1);
      for(let n=0;n<4;n++){const finger=ball(0xf2cba3,g,sign*(n-1.5)*.065,.10,-.11,.042,.14,.045);finger.rotation.z=sign*-.13;ball(0xe9b88d,g,sign*(n-1.5)*.065,.18,-.08,.043,.06,.045)}
      const thumb=ball(0xf4cba0,g,-sign*.13,.06,.04,.07,.14,.06);thumb.rotation.z=sign*-.7;
      return {g,base:g.position.clone()};}
    const left=hand(-1),right=hand(1);
    const fan=new T.Group();fan.position.set(0,-.57,-1.85);rig.add(fan);

    // Every held card is a real independent 3D mesh with a separate touch/click target.
    const cardMaterials=new Map(),cards3d=[],tableMeshes=[],flying=[];
    const cardGeo=new T.PlaneGeometry(.235,.335);
    const flameTime={value:0};
    const flameMaterial=maxHD?new T.ShaderMaterial({
      uniforms:{time:flameTime},transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,side:T.DoubleSide,
      vertexShader:`varying vec2 coords;
        void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`
        uniform float time;
        varying vec2 coords;
        void main(){
          vec2 p=(coords-.5)*vec2(1.52,1.42);
          vec2 edge=abs(p)-.5;
          float distance=length(max(edge,0.0))+min(max(edge.x,edge.y),0.0);
          float along=edge.x>edge.y?p.y*39.0+p.x*9.0:p.x*39.0+p.y*9.0;
          float tongues=pow(.5+.5*sin(along-time*7.0+sin(along*.57-time*4.0)),3.0);
          float extent=.032+.16*tongues*(.65+.35*sin(along*1.36+time*9.0));
          float outside=smoothstep(-.024,.008,distance);
          float fade=outside*(1.0-smoothstep(.008,extent,distance));
          float rim=1.0-smoothstep(.004,.026,abs(distance));
          float heat=1.0-smoothstep(.0,.09,max(distance,0.0));
          vec3 blue=mix(vec3(.20,.13,1.0),vec3(.65,1.0,.97),heat);
          gl_FragColor=vec4(blue,clamp(fade*.78+rim*.62,0.0,1.0));
        }`
    }):null;
    const flameGeometries=new Map();
    function addFlame(card){
      if(!flameMaterial)return;
      const {width,height}=card.geometry.parameters;
      if(!flameGeometries.has(card.geometry)){
        flameGeometries.set(card.geometry,new T.PlaneGeometry(width*1.52,height*1.42));
      }
      const flame=new T.Mesh(flameGeometries.get(card.geometry),flameMaterial);
      flame.position.z=.003;
      flame.renderOrder=3;
      card.add(flame);
    }
    const tableGeo=new T.PlaneGeometry(.69,.98);
    const tableRoot=new T.Group();scene.add(tableRoot);const tableGlow=new T.PointLight(0xf3c56c,0,5);tableGlow.position.set(0,1.45,-.4);scene.add(tableGlow);
    let cardKey='',handCards=[],handSelected=new Set(),scrollOffset=0,tableSignature='',tableBooted=false;
    const raycaster=new T.Raycaster(),mouse=new T.Vector2();
    let onPick=pendingHandler,onTarget=pendingTarget;
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    function material(id){
      if(cardMaterials.has(id))return cardMaterials.get(id);
      const c=document.createElement('canvas');const scale=maxHD?2:1;c.width=256*scale;c.height=356*scale;
      const g=c.getContext('2d'),rank=['3','4','5','6','7','8','9','10','J','Q','K','A','2'][Math.floor(id/4)],suit=['♠','♣','♦','♥'][id%4];
      g.scale(scale,scale);
      const red=id%4>1,ink=red?'#a73145':'#173e35';
      const bg=g.createLinearGradient(0,0,256,356);bg.addColorStop(0,'#fffefa');bg.addColorStop(1,'#eee0bc');
      g.fillStyle=bg;g.fillRect(0,0,256,356);
      g.strokeStyle='#bda575';g.lineWidth=7;g.strokeRect(10,10,236,336);
      g.strokeStyle='#ded0ab';g.lineWidth=2;g.strokeRect(18,18,220,320);
      g.strokeStyle='#c5af826b';g.lineWidth=1;
      for(let n=0;n<8;n++){g.beginPath();g.moveTo(38+n*25,26);g.lineTo(38+n*25,330);g.stroke();}
      g.fillStyle=ink;g.textBaseline='middle';g.textAlign='left';
      g.font='bold 57px Georgia,serif';g.fillText(rank,27,61);
      g.font='47px Georgia,serif';g.fillText(suit,29,114);
      g.save();g.translate(256,356);g.rotate(Math.PI);g.font='bold 57px Georgia,serif';g.fillText(rank,27,61);g.font='47px Georgia,serif';g.fillText(suit,29,114);g.restore();
      g.textAlign='center';g.globalAlpha=.15;g.font='190px Georgia,serif';g.fillText(suit,128,188);g.globalAlpha=1;
      g.fillStyle=ink;g.font=['J','Q','K'].includes(rank)?'bold 100px Georgia,serif':'104px Georgia,serif';
      g.fillText(['J','Q','K'].includes(rank)?rank:suit,128,190);
      g.font='23px Georgia,serif';g.fillText('❖',128,267);
      const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(maxHD?16:4,renderer.capabilities.getMaxAnisotropy());
      const m=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false});cardMaterials.set(id,m);return m;
    }
    function visibleWidth(){return 2*Math.tan(camera.fov*Math.PI/360)*1.85*camera.aspect;}
    function limitScroll(){
      const full=Math.max(0,(handCards.length-1)*.27+.235);
      return Math.max(0,(full-(visibleWidth()-.12))/2);
    }
    function adjustScroll(){scrollOffset=clamp(scrollOffset,-limitScroll(),limitScroll());}
    // Reuse GPU card meshes when only the selection changes. The old path
    // rebuilt all 13 meshes on every tap, interrupting easing and causing GC.
    function sync(cards,selected=[]){
      const key=cards.join(',')+'|'+[...selected].sort((a,b)=>a-b).join(',');
      if(key===cardKey)return;
      cardKey=key;
      const nextHand=cards.join(','),sameHand=handCards.join(',')===nextHand;
      handSelected=new Set(selected);
      if(sameHand)return; // Frame loop animates the same meshes toward their new selected offsets.
      const previous=new Map(cards3d.map(m=>[m.userData.cardId,m]));
      handCards=[...cards];
      fan.clear();cards3d.length=0;
      handCards.forEach((id,i)=>{
        let m=previous.get(id);
        if(!m){m=new T.Mesh(cardGeo,material(id));addFlame(m);m.position.set(0,0,0);}
        m.userData.cardId=id;
        m.userData.baseX=(i-(handCards.length-1)/2)*.27;
        m.userData.baseY=-Math.abs(i-(handCards.length-1)/2)*.006;
        // X is static in the frame loop; update it on reorder/hand changes.
        m.position.x=m.userData.baseX;
        if(!previous.has(id))m.position.y=m.userData.baseY;
        m.rotation.z=-(i-(handCards.length-1)/2)*.011;
        fan.add(m);cards3d.push(m);
      });
      adjustScroll();
    }
    function resetTable(){tableRoot.clear();tableMeshes.length=0;flying.length=0;tableSignature='';tableBooted=true;}
    function setTable(entries=[],animateLatest=true){
      const safe=entries.filter(p=>Array.isArray(p.cards)&&p.cards.every(id=>Number.isInteger(id)&&id>=0&&id<52));
      const sig=safe.map(p=>(p.id??0)+':'+p.actor+':'+p.cards.join(',')).join('|');
      if(sig===tableSignature){tableBooted=true;return;}
      const previous=tableSignature;tableSignature=sig;
      const newest=safe.at(-1),isNew=tableBooted&&!!newest&&!previous.includes((newest.id??0)+':'+newest.actor+':'+newest.cards.join(','));
      tableRoot.clear();tableMeshes.length=0;flying.length=0;
      safe.forEach((play,batch)=>{
        if(isNew&&batch===safe.length-1)characters?.triggerPlay((play.actor-mySeat+4)%4,performance.now());
        const spread=Math.min(.31,3.15/Math.max(1,play.cards.length-1));
        const lane=(batch-(safe.length-1)/2)*.20;
        play.cards.forEach((id,i)=>{
          const m=new T.Mesh(tableGeo,material(id));
          addFlame(m);
          const fresh=batch===safe.length-1;m.scale.set(fresh?1.02:.80,fresh?1.02:.80,1);
          const destination=new T.Vector3(lane+(i-(play.cards.length-1)/2)*spread,.065+batch*.004,-.20-(safe.length-1-batch)*.85);
          m.rotation.x=-Math.PI/2;
          m.position.copy(destination);
          tableRoot.add(m);tableMeshes.push(m);
          if(animateLatest&&isNew&&batch===safe.length-1){
            const relative=(play.actor-mySeat+4)%4;
            const from=relative===0?camera.localToWorld(new T.Vector3(0,-.52,-1.65))
              :(characters?.handWorld(relative)||new T.Vector3(0,1.0,-2.2));
            m.userData.fly={from,to:destination.clone(),at:performance.now()+i*35,duration:450};
            m.position.copy(from);m.rotation.x=0;flying.push(m);
          }
        });
      });
      tableBooted=true;
    }
    // Dragging the hand scrolls individual non-overlapping cards on narrow devices.
    const canvas=renderer.domElement;canvas.setAttribute('aria-label','Bàn 3D: chạm lá bài hoặc model đối thủ để chọn');
    canvas.tabIndex=0;
    let pointer=null,keyboardCard=0;
    function pick(x,y){
      if(!cards3d.length&&!characters)return;
      const rect=canvas.getBoundingClientRect();
      mouse.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);
      raycaster.setFromCamera(mouse,camera);
      const hit=raycaster.intersectObjects(cards3d,false)[0];
      if(hit?.object?.userData?.cardId!==undefined){onPick?.(hit.object.userData.cardId);return}
      if(!characters||!onTarget)return;
      const tableHit=raycaster.intersectObjects([table,felt],false)[0]?.distance??Infinity;
      let nearest=tableHit, target=null;
      for(let rel=1;rel<4;rel++){
        const seat=(mySeat+rel)%4;
        if(pickableSeats&&!pickableSeats.includes(seat))continue;
        const hit=raycaster.intersectObject(characters.actors[rel].root,true).find(hit=>hit.object.parent?.name!=='seat furniture');
        if(hit&&hit.distance<nearest){nearest=hit.distance;target=seat}
      }
      if(target!==null)onTarget(target);
    }
    let pickableSeats=pendingPickableSeats;
    const outlineMaterial=new T.ShaderMaterial({
      side:T.BackSide, depthWrite:false,
      vertexShader:`void main(){
        vec4 p=modelViewMatrix*vec4(position,1.0);
        p.xyz+=normalize(normalMatrix*normal)*clamp(-p.z*.0035,.012,.036);
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader:'void main(){gl_FragColor=vec4(1.0,.055,.065,1.0);}'
    });
    let highlightedActor=null, outlines=[];
    function highlight(seat){
      const rel=Number.isInteger(seat)?(seat-mySeat+4)%4:0;
      const actor=rel>0?characters?.actors[rel]:null;
      if(actor===highlightedActor)return;
      for(const mesh of outlines)mesh.removeFromParent();
      outlines=[];
      highlightedActor=actor;
      if(!actor)return;
      const meshes=[];
      actor.root.traverse(mesh=>{
        if(mesh.isMesh&&mesh.parent?.name!=='seat furniture')meshes.push(mesh);
      });
      for(const mesh of meshes){
        const outline=new T.Mesh(mesh.geometry,outlineMaterial);
        outline.raycast=()=>{};
        outline.renderOrder=2;
        mesh.add(outline);
        outlines.push(outline);
      }
    }
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0&&e.pointerType==='mouse')return;
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,offset:scrollOffset,moved:false};
      try{canvas.setPointerCapture(e.pointerId)}catch{}
    });
    canvas.addEventListener('pointermove',e=>{
      if(!pointer||pointer.id!==e.pointerId)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(Math.hypot(dx,dy)>8)pointer.moved=true;
      if(pointer.moved){const rect=canvas.getBoundingClientRect();scrollOffset=clamp(pointer.offset+dx/Math.max(1,rect.width)*visibleWidth(),-limitScroll(),limitScroll());}
    });
    canvas.addEventListener('pointerup',e=>{
      if(!pointer||pointer.id!==e.pointerId)return;
      const wasMove=pointer.moved;pointer=null;if(!wasMove)pick(e.clientX,e.clientY);
    });
    canvas.addEventListener('pointercancel',()=>pointer=null);
    canvas.addEventListener('wheel',e=>{if(!cards3d.length)return;if(limitScroll()<=0)return;e.preventDefault();scrollOffset=clamp(scrollOffset-e.deltaY*.002-e.deltaX*.002,-limitScroll(),limitScroll());},{passive:false});
    canvas.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();keyboardCard=clamp(keyboardCard+(e.key==='ArrowRight'?1:-1),0,handCards.length-1);scrollOffset=clamp(-((keyboardCard-(handCards.length-1)/2)*.27),-limitScroll(),limitScroll());}
      if((e.key==='Enter'||e.key===' ')&&handCards[keyboardCard]!==undefined&&typeof onPick==='function'){e.preventDefault();onPick(handCards[keyboardCard]);}
    });
    const bar=window.PawSaloon?.create(T,scene,{low:preferLow,maxHD});let specialUntil=0,specialPower=0;
    const propCard=new T.Mesh(cardGeo,material(47));rig.add(propCard);propCard.visible=false;
    const glove=new T.Group();right.g.add(glove);ball(0xf19c48,glove,0,.1,-.18,.26,.24,.25);box(0xf5de9a,glove,0,-.1,-.1,.3,.12,.2);glove.visible=false;
    const gun=new T.Group();right.g.add(gun);box(0x5bc5da,gun,0,.18,-.24,.15,.18,.48);box(0xf2c356,gun,0,.07,-.08,.13,.24,.14);ball(0xf099bc,gun,0,.34,-.19,.12,.12,.2);gun.visible=false;
    const drops=Array.from({length:28},()=>{let d=ball(0x73d8f4,scene,0,0,0,.035);d.visible=false;return d});
    const stars=Array.from({length:8},()=>{let d=mesh(new T.OctahedronGeometry(.1),0xffdf6a,scene);d.visible=false;return d});
    let animation=null;
    function act(kind,target=1){const start=performance.now();animation={kind,target,start,duration:kind==='peek'?1900:1500};actionUntil=start+animation.duration;if(['react','punch','water'].includes(kind))characters?.triggerReact(Math.max(1,Math.min(3,target)),start);}
    function special(kind,power=.8){specialUntil=performance.now()+750;specialPower=Math.max(0,Math.min(1,power));tableGlow.color.setHex(kind==='heart_pig'?0xff6b93:kind==='long_straight'?0x79dfff:kind==='cut_quad'?0xffba52:0xf2dc9f);}
    if(maxHD){
      table.receiveShadow=true;
      felt.receiveShadow=true;
      for(const animal of animals)animal.g.traverse(mesh=>{
        if(mesh.isMesh&&mesh.material?.isMeshStandardMaterial){
          mesh.castShadow=true;
          mesh.receiveShadow=true;
        }
      });
    }
    function frame(now){if(document.querySelector('#game').hidden)return;
      const breath=Math.sin(now*.0018)*.012;bar?.update(now);characters?.update(now);tableGlow.intensity=now<specialUntil?specialPower*(1.6+Math.sin(now*.026)*.65):0;
      left.g.position.copy(left.base);right.g.position.copy(right.base);left.g.rotation.set(0,0,0);right.g.rotation.set(0,0,0);
      left.g.position.y+=breath;right.g.position.y+=breath;fan.position.set(scrollOffset,-.57+breath,-1.85);fan.rotation.set(0,0,0);
      cards3d.forEach(m=>{const rise=handSelected.has(m.userData.cardId)?.115:0;m.position.y+=(m.userData.baseY+rise-m.position.y)*.23;m.position.z+=((handSelected.has(m.userData.cardId)?.075:0)-m.position.z)*.23;});
      for(let i=flying.length-1;i>=0;i--){const m=flying[i],f=m.userData.fly,p=clamp((now-f.at)/f.duration,0,1),ease=1-Math.pow(1-p,3);m.position.lerpVectors(f.from,f.to,ease);m.position.y+=Math.sin(Math.PI*p)*.45;m.rotation.x=-Math.PI/2*ease;if(p>=1){m.position.copy(f.to);m.rotation.x=-Math.PI/2;flying.splice(i,1);}}
      camera.position.copy(baseCamera);camera.rotation.copy(baseRotation);if(now<specialUntil){const p=(specialUntil-now)/750,glow=Math.sin(Math.PI*(1-p));camera.position.z-=glow*.32*specialPower;camera.rotation.x-=glow*.022*specialPower;camera.position.x+=Math.sin(now*.055)*glow*.028*specialPower;}
      // Character rigs animate shoulder, elbow, torso, head, paws and seated legs independently.
      propCard.visible=false;glove.visible=false;gun.visible=false;drops.forEach(d=>d.visible=false);stars.forEach(d=>d.visible=false);
      if(animation){const p=Math.min(1,(now-animation.start)/animation.duration),pulse=Math.sin(Math.PI*p),kind=animation.kind;const targetIndex=Math.max(0,Math.min(2,animation.target-1)),victim=animals[targetIndex],aim=victim.g.position;
        if(kind==='peek'){camera.position.x+=pulse*aim.x*.18;camera.position.y+=pulse*.18;camera.rotation.z=pulse*.08;left.g.position.y+=pulse*.27;left.g.rotation.z=-pulse*.4;fan.position.y-=pulse*.18;victim.head.rotation.y=pulse*.3;}
        if(kind==='swap'||kind==='drop'||kind==='play'){propCard.visible=true;propCard.position.copy(right.g.position);propCard.position.y+=.18;propCard.position.z-=.2;propCard.rotation.set(0,pulse*.6,-pulse*.3);right.g.position.x+=pulse*(kind==='swap'?aim.x*.22:-.35);right.g.position.z-=pulse*(kind==='drop'?0:1.4);right.g.position.y+=pulse*(kind==='drop'?-.8:.3);propCard.position.copy(right.g.position).add(new T.Vector3(0,.18,-.2));fan.rotation.z=pulse*.06;}
        if(kind==='punch'){glove.visible=true;right.g.position.x+=pulse*aim.x*.18;right.g.position.z-=pulse*1.8;right.g.position.y+=pulse*.6;right.g.rotation.x=-pulse*.4;victim.head.rotation.z=pulse*.35;}
        if(kind==='water'||kind==='report'){gun.visible=true;right.g.position.y+=pulse*.3;right.g.rotation.y=-pulse*aim.x*.18;const origin=new T.Vector3();gun.getWorldPosition(origin);drops.forEach((d,i)=>{const t=(p*3+i/28)%1;d.visible=p>.12&&p<.9;d.position.lerpVectors(origin,new T.Vector3(aim.x,1.5,aim.z),t);d.position.y+=Math.sin(t*Math.PI)*.35;d.position.x+=Math.sin(i*17)*.08;});victim.head.rotation.z=Math.sin(p*40)*pulse*.12;}
        if(kind==='react')victim.head.rotation.z=Math.sin(p*20)*pulse*.15;if(['punch','water','report','react'].includes(kind)&&p>.4){stars.forEach((s,i)=>{s.visible=true;const theta=now*.008+i*Math.PI/4;s.position.set(aim.x+Math.cos(theta)*.7,2+Math.sin(theta)*.25,aim.z+.1);s.rotation.y=theta});}
        if(p>=1)animation=null;
      }
      flameTime.value=now*.001;
      renderer.render(scene,camera);
    }
    new ResizeObserver(()=>{const {width,height}=host.getBoundingClientRect();if(!width||!height)return;if(maxHD){const tall=height>width;renderer.setPixelRatio(Math.min((tall?1080:1920)/width,(tall?1920:1080)/height));}renderer.setSize(width,height);camera.aspect=width/height;const portrait=height>width*1.12;camera.fov=portrait?60:51;baseCamera.set(0,portrait?4.0:3.55,portrait?6.3:5.12);camera.position.copy(baseCamera);camera.lookAt(0,.05,-.6);baseRotation.copy(camera.rotation);rig.scale.setScalar(portrait?.94:1);rig.position.y=portrait?.03:-.04;camera.updateProjectionMatrix();adjustScroll()}).observe(host);
    renderer.setAnimationLoop(frame);api={sync,act,setTable,resetTable,special,setSeat(seat){mySeat=seat;highlight(pendingHighlight);characters?.setSkins(pendingSkins,mySeat)},setSkins(skins){characters?.setSkins(skins,mySeat)},setOnSelect(fn){onPick=fn},setOnTarget(fn){onTarget=fn},highlight,setPickableSeats(seats){pickableSeats=seats}};highlight(pendingHighlight);sync(pendingCards,pendingSelected);setTable(pendingTable,false);host.closest('#game')?.classList.add('hand-3d');return api;
  }
  return {init,highlight(seat){pendingHighlight=seat;api?.highlight(seat)},setPickableSeats(seats){pendingPickableSeats=seats;api?.setPickableSeats(seats)},setSeat(seat){pendingSeat=Number.isInteger(seat)?seat:0;api?.setSeat(pendingSeat)},setSkins(skins){pendingSkins=Array.isArray(skins)?[...skins]:[];api?.setSkins(pendingSkins)},sync(cards,selected=[]){pendingCards=[...cards];pendingSelected=[...selected];api?.sync(cards,selected)},setOnSelect(fn){pendingHandler=fn;api?.setOnSelect(fn)},setOnTarget(fn){pendingTarget=fn;api?.setOnTarget(fn)},setTable(plays=[],animateLatest=true){pendingTable=plays.map(p=>({...p,cards:[...p.cards]}));api?.setTable(pendingTable,animateLatest)},resetTable(){pendingTable=[];api?.resetTable()},act(kind,target=1){api?.act(kind,target)},special(type,power){api?.special(type,power)},busy(){return performance.now()<actionUntil}};
})();


