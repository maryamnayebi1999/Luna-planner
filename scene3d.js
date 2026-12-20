(() => {
  const THREE = window.THREE;
  const shells=[...document.querySelectorAll('.scene-shell')];
  if(!shells.length)return;
  if(!THREE){showSceneError('کتابخانه سه‌بعدی بارگذاری نشد. اتصال اینترنت را بررسی و دوباره تلاش کن.');return;}
  try {
  const renderer=new THREE.WebGLRenderer({antialias:false,alpha:true,powerPreference:'default',failIfMajorPerformanceCaveat:false,depth:true,stencil:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  if('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace=THREE.SRGBColorSpace;
  else if('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.domElement.setAttribute('aria-label','محیط سه‌بعدی تعاملی ماه بنفش');
  let scene,camera,activeShell,roomGroup,luna=null,room='library',frame=0,drag=null,raf=0;
  let yaw=0,ambient=null,voiceVolume=.8,pressedAt=null,selectedObject=null,raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const clock=new THREE.Clock();
  const mat=(color,roughness=.72,metalness=.05)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const palette={wall:0x241a32,floor:0x30213c,wood:0x68465d,gold:0xd9b47a,purple:0x9664ba,lilac:0xc9a2e8,pink:0xd58ebd,green:0x5c927e,blue:0x668eb0};
  function box(parent,w,h,d,x,y,z,material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
  function sphere(parent,r,x,y,z,material,sx=1,sy=1,sz=1){const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m}
  function cylinder(parent,rt,rb,h,x,y,z,material,segments=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
  function baseRoom(){
    scene=new THREE.Scene();scene.background=new THREE.Color(0x171020);scene.fog=new THREE.Fog(0x171020,12,25);
    camera=new THREE.PerspectiveCamera(42,1,.1,80);camera.position.set(0,4.0,9.5);camera.lookAt(0,1.25,0);
    scene.add(new THREE.HemisphereLight(0xcbb2ff,0x21172c,2.1));
    const key=new THREE.DirectionalLight(0xffe6d2,2.5);key.position.set(-4,8,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
    const glow=new THREE.PointLight(0xb77aff,34,14);glow.position.set(3,3,1);scene.add(glow);
    roomGroup=new THREE.Group();scene.add(roomGroup);
    const floor=box(roomGroup,13,.25,12,0,-.16,0,mat(palette.floor,.95));
    box(roomGroup,13,5,.22,0,2.35,-5.7,mat(palette.wall));
    box(roomGroup,.22,5,11.5,-6.4,2.35,0,mat(0x30223b));
    box(roomGroup,.22,5,11.5,6.4,2.35,0,mat(0x30223b));
    // luminous arched window and moon
    const windowFrame=new THREE.Mesh(new THREE.TorusGeometry(1.05,.075,10,40,Math.PI),mat(palette.gold,.4,.45));windowFrame.position.set(-3.9,2.9,-5.52);windowFrame.rotation.z=Math.PI;roomGroup.add(windowFrame);
    box(roomGroup,2.1,2.05,.08,-3.9,1.9,-5.58,mat(0x4b3b64));
    sphere(roomGroup,.43,-4.55,3.45,-5.3,mat(0xf1d6a5,.3,.2));
    // star motes
    const count=140,positions=new Float32Array(count*3);for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*12;positions[i*3+1]=Math.random()*5+.3;positions[i*3+2]=(Math.random()-.5)*10-1}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));const stars=new THREE.Points(geo,new THREE.PointsMaterial({color:0xe9d5ff,size:.045,transparent:true,opacity:.8}));stars.name='motes';roomGroup.add(stars);
  }
  function addShelf(x,z=-4.7){
    const wood=mat(0x69475b),dark=mat(0x35243d);box(roomGroup,2.8,3.2,.35,x,1.6,z,wood);
    for(let y=.45;y<3.1;y+=.78){box(roomGroup,2.65,.12,.58,x,y,z+.25,dark);for(let i=0;i<8;i++){const colors=[0x9e6d9d,0x6f83a6,0xc08d79,0x7d9a83,0x9878b6];const b=box(roomGroup,.19,.48+Math.random()*.25,.24,x-1.15+i*.32,y+.32,z+.18,mat(colors[(i+Math.floor(y*4))%colors.length]));b.rotation.z=(Math.random()-.5)*.09;b.userData.action='book';b.userData.label='کتابخانه ماه'}}
  }
  function makeLuna(){
    const g=new THREE.Group();g.name='Luna3D';
    const skin=mat(0xffd9d2),hair=mat(0x33213f),dress=mat(0x9d72bd),light=mat(0xe9c9ff),eye=mat(0x35233e),shoe=mat(0x4a3658);
    // legs
    const legL=cylinder(g,.105,.13,.72,-.18,.48,0,skin),legR=cylinder(g,.105,.13,.72,.18,.48,0,skin);legL.name='legL';legR.name='legR';
    sphere(g,.15,-.18,.1,.13,shoe,1.25,.55,1.5);sphere(g,.15,.18,.1,.13,shoe,1.25,.55,1.5);
    // torso, collar and head
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.55,5,12),dress);torso.position.y=1.28;torso.castShadow=true;g.add(torso);torso.name='torso';
    sphere(g,.18,0,1.72,.02,light,1.25,.6,1);
    sphere(g,.48,0,2.35,0,skin,1,.98,.92);
    sphere(g,.5,0,2.54,-.055,hair,1.04,.78,.98);
    sphere(g,.22,-.35,2.3,.04,hair,1.1,1.1,1.05);sphere(g,.22,.35,2.3,.04,hair,1.1,1.1,1.05);
    sphere(g,.045,-.16,2.38,.42,eye,1,1.2,.65);sphere(g,.045,.16,2.38,.42,eye,1,1.2,.65);
    sphere(g,.025,0,2.22,.44,mat(0xd77c9d));
    // headband star
    const star=new THREE.Mesh(new THREE.OctahedronGeometry(.15),mat(0xf2d88e,.3,.45));star.position.set(0,2.92,0);g.add(star);
    // pivot arms with hands
    const arms=[];
    for(const side of [-1,1]){const pivot=new THREE.Group();pivot.position.set(side*.34,1.62,0);g.add(pivot);const arm=cylinder(pivot,.105,.09,.66,0,-.34,0,skin);arm.rotation.z=side*-.12;sphere(pivot,.11,0,-.7,0,skin);pivot.name=side<0?'armL':'armR';arms.push(pivot)}
    g.userData.arms=arms;g.userData.baseY=0;g.position.set(1.65,0,1.1);g.scale.setScalar(.9);roomGroup.add(g);return g;
  }
  function buildRoom(type){
    room=type;baseRoom();
    const wood=mat(palette.wood),purple=mat(palette.purple),pink=mat(palette.pink),gold=mat(palette.gold,.35,.4);
    if(type==='library'){
      addShelf(-2.5);addShelf(1.0);box(roomGroup,2.2,.3,1.2,0,.8,1.7,wood);cylinder(roomGroup,.08,.08,.9,-.6,1.25,1.7,gold);sphere(roomGroup,.22,0,1.5,1.7,mat(0x8ac6bc));
      // open book on table
      box(roomGroup,.8,.07,.58,0,1.02,1.1,mat(0xe8d8c5));box(roomGroup,.04,.09,.6,0,1.07,1.1,purple);
      for(let i=0;i<3;i++){cylinder(roomGroup,.08,.08,.55,2.5+i*.35,.35,2.1,mat([0x9d76c1,0xc18aab,0x7b9b93][i]));}
    } else if(type==='medical'){
      addShelf(-2.8);box(roomGroup,2.4,.16,1.2,.5,.9,1.8,wood);cylinder(roomGroup,.3,.3,1.2,.5,1.55,1.8,mat(0xe4d6c6));
      // stylized anatomy model on pedestal
      cylinder(roomGroup,.42,.48,.25,2.6,.18,-.4,gold);cylinder(roomGroup,.08,.08,1.1,2.6,.82,-.4,mat(0xd7c8b9));sphere(roomGroup,.27,2.6,1.55,-.4,mat(0xd8c6b7));
      for(let y=.75;y<1.6;y+=.16){const rib= new THREE.Mesh(new THREE.TorusGeometry(.36-(y-.75)*.1,.035,6,24,Math.PI),mat(0xd8c6b7));rib.position.set(2.6,y,-.4);rib.rotation.x=Math.PI/2;roomGroup.add(rib)}
      for(let i=0;i<4;i++)box(roomGroup,.16,.55,.16,-1.7+i*.42,.65,2.2,mat(0x7197a0));
    } else if(type==='cinema'){
      box(roomGroup,5,2.7,.16,0,2.25,-5.3,mat(0x100c19));const screen=box(roomGroup,4.65,2.35,.04,0,2.25,-5.18,mat(0x6f4a8d));screen.userData.action='cinema';
      for(let x of [-2.4,0,2.4]){box(roomGroup,1.4,.65,1.1,x,.65,2.1,mat(0x70435f));box(roomGroup,1.4,.85,.25,x,1.35,1.65,mat(0x8c5577));}
      for(let i=0;i<8;i++){const beam=new THREE.Mesh(new THREE.ConeGeometry(.12,.8,12),mat(0xf3d7a4));beam.position.set(-2.4+i*.68,3.5,-3.8);beam.rotation.x=Math.PI;roomGroup.add(beam)}
    } else if(type==='gaming'){
      box(roomGroup,3.7,.22,1.4,0,1.35,1.7,wood);box(roomGroup,2.1,1.35,.12,0,2.55,1.1,mat(0x111722));const monitor=box(roomGroup,1.9,1.15,.04,0,2.55,1.02,mat(0x68518f));monitor.userData.action='gaming';
      for(let i=0;i<3;i++){cylinder(roomGroup,.17,.17,.6,-1.1+i*1.1,.55,2.3,mat([0x9862c1,0x55a9bb,0xd66fa8][i]));}
      box(roomGroup,.8,.65,.75,2.3,.55,-.3,mat(0x242c42));
    } else if(type==='beauty'){
      box(roomGroup,3.6,.18,1.3,0,1.05,1.6,wood);for(let i=0;i<6;i++){const h=.35+Math.random()*.4;cylinder(roomGroup,.12,.15,h,-1.35+i*.54,1.15+h/2,1.45,mat([0xd4a1bf,0x8eb7b0,0xb7a2d8,0xe5cda6][i%4]));cylinder(roomGroup,.07,.07,.12,-1.35+i*.54,1.15+h+.06,1.45,gold).userData.action='beauty'}
      const mirror=new THREE.Mesh(new THREE.CircleGeometry(.85,40),mat(0x8ca4bc,.25,.3));mirror.position.set(0,2.65,-5.5);roomGroup.add(mirror);const ring=new THREE.Mesh(new THREE.TorusGeometry(.9,.06,10,40),gold);ring.position.copy(mirror.position);roomGroup.add(ring);
      for(let i=0;i<3;i++)sphere(roomGroup,.16,2+i*.28,1.1,1.7,mat(0xe8a9c5));
    } else if(type==='yoga'){
      // zen pond, lotus, lanterns and mat
      const pond=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,.12,48),mat(0x315c65,.25,.25));pond.position.set(-1.6,.05,1.4);roomGroup.add(pond);
      for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.CircleGeometry(.28,24),mat(0x6eaa88));leaf.rotation.x=-Math.PI/2;leaf.position.set(-2.5+Math.random()*1.8,.13,1+Math.random());roomGroup.add(leaf);sphere(roomGroup,.09,leaf.position.x,.18,leaf.position.z,mat(0xd98db7))}
      box(roomGroup,2.4,.07,1.1,1.1,.08,2.4,mat(0x8e668e));for(let x of [-4.6,4.6]){cylinder(roomGroup,.12,.16,1.5,x,.75,-2.5,mat(0x96765e));sphere(roomGroup,.2,x,1.55,-2.5,mat(0xffd69a))}
      luna=makeLuna();
    }
    if(type!=='yoga')luna=null;
    const starLight=new THREE.PointLight(type==='yoga'?0x91e1c4:0xd7a5ff,18,8);starLight.position.set(-3,3,2);roomGroup.add(starLight);
    // tiny floating decorative orbs
    for(let i=0;i<9;i++){const orb=sphere(roomGroup,.045,(Math.random()-.5)*8,1+Math.random()*3,(Math.random()-.5)*6,mat(i%2?0xe2b7ef:0xf2d99c,.3,.25));orb.userData.floatSeed=Math.random()*6}
  }
  function chooseShell(){const active=document.querySelector('.page.active');if(active){const own=active.querySelector('.scene-shell');if(own)return own}return document.querySelector('.scene-shell.home-scene')||shells[0]}
  function resize(){if(!activeShell||!camera)return;const rect=activeShell.getBoundingClientRect();if(rect.width<2||rect.height<2)return;const w=Math.floor(rect.width),h=Math.floor(rect.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  let resizeObserver=null;
  function enter(type){const target=chooseShell();if(!target)return;activeShell=target;if(renderer.domElement.parentElement!==target){target.innerHTML='';target.appendChild(renderer.domElement)}buildRoom(type);if(resizeObserver)resizeObserver.disconnect();if('ResizeObserver' in window){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(target)}requestAnimationFrame(resize)}
  function pose(command){if(!luna)return;const [left,right]=luna.userData.arms;left.rotation.set(0,0,0);right.rotation.set(0,0,0);if(command==='breathe'){left.rotation.z=-1.05;right.rotation.z=1.05}else if(command==='stretch'){left.rotation.z=-2.35;right.rotation.z=2.35}else if(command==='tree'){left.rotation.z=-1.35;right.rotation.z=1.35;luna.rotation.z=.04}else if(command==='relax'){left.rotation.z=-.2;right.rotation.z=.2}else if(command==='stop'){left.rotation.z=0;right.rotation.z=0;luna.rotation.z=0}luna.userData.pose=command;}
  function speak(text){if(!('speechSynthesis'in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='fa-IR';u.rate=.88;u.pitch=1.15;u.volume=voiceVolume;window.speechSynthesis.speak(u)}
  function lunaCommand(command){if(!luna){enter('yoga')}pose(command);const messages={breathe:'با من نفس بکش؛ چهار شماره دم، کمی مکث، و شش شماره بازدم.',stretch:'دست‌ها را به‌آرامی بالا ببر و بدون فشار، کشش را نگه دار.',tree:'اگر راحتی، وزن را روی یک پا منتقل کن؛ کنار دیوار تمرین کن تا تعادلت حفظ شود.',relax:'شانه‌ها را رها کن، فک را نرم کن و چند لحظه فقط استراحت کن.',stop:'حرکت را متوقف کردیم. هر وقت آماده بودی ادامه می‌دهیم.'};const msg=messages[command]||messages.relax;const box=document.getElementById('luna-message');if(box)box.textContent=msg;const status=document.querySelector('.luna-status');if(status)status.textContent=command==='stop'?'● متوقف':'● در حال همراهی';return msg;}
  function setLunaVisible(show){if(show&&room!=='yoga')enter('yoga')}
  function animate(){raf=requestAnimationFrame(animate);const t=clock.getElapsedTime();if(roomGroup){roomGroup.children.forEach(o=>{if(o.userData.floatSeed!==undefined)o.position.y+=Math.sin(t*1.3+o.userData.floatSeed)*.0009});const motes=roomGroup.getObjectByName('motes');if(motes)motes.rotation.y=t*.012}if(selectedObject?.userData.target){selectedObject.position.lerp(selectedObject.userData.target,.035);selectedObject.rotation.y=Math.sin(t*1.5)*.08}if(luna){luna.position.y=Math.sin(t*1.7)*.035;if(luna.userData.pose==='breathe'){luna.scale.y=.9+Math.sin(t*1.2)*.012}else{luna.scale.y=.9}const arms=luna.userData.arms;if(luna.userData.pose!=='stretch'&&luna.userData.pose!=='tree'&&luna.userData.pose!=='breathe'){arms[0].rotation.z+=Math.sin(t*1.5)*.0008;arms[1].rotation.z-=Math.sin(t*1.5)*.0008}}renderer.render(scene,camera)}
  renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw};renderer.domElement.setPointerCapture?.(e.pointerId)});
  renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;yaw=drag.yaw+(e.clientX-drag.x)*.006;camera.position.x=Math.sin(yaw)*9.5;camera.position.z=Math.cos(yaw)*9.5;camera.lookAt(0,1.25,0)});
  function sceneHint(message){if(!activeShell)return;let tip=activeShell.querySelector('.scene-toast');if(!tip){tip=document.createElement('div');tip.className='scene-toast';activeShell.appendChild(tip)}tip.textContent=message;tip.classList.add('show');clearTimeout(tip._timer);tip._timer=setTimeout(()=>tip.classList.remove('show'),2600)}
  function interactAt(e){const rect=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(roomGroup.children,true);const hit=hits.find(h=>h.object.userData.action);if(!hit)return;const obj=hit.object;const action=obj.userData.action;if(action==='book'){selectedObject=obj;obj.userData.original=obj.position.clone();obj.userData.target=new THREE.Vector3(0,1.35,1.2);sceneHint('📖 کتاب از قفسه بیرون آمد؛ دوباره لمسش کن تا انتخابش کنی.')}else if(action==='cinema')sceneHint('🎬 پرده سینما انتخاب شد؛ فهرست فیلم‌هایت را در همین اتاق مدیریت کن.');else if(action==='gaming')sceneHint('🎮 کنسول و مانیتور گیمینگ آماده‌اند؛ بازی‌هایت را از فهرست مدیریت کن.');else if(action==='beauty')sceneHint('🌸 محصول انتخاب شد؛ موجودی و روتین را در آتلیه ثبت کن.')}
  renderer.domElement.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)interactAt(e);drag=null});renderer.domElement.addEventListener('pointercancel',()=>drag=null);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-scene-go]');if(b){enter(b.dataset.sceneGo);}});
  document.querySelectorAll('[data-luna]').forEach(b=>b.addEventListener('click',()=>{const msg=lunaCommand(b.dataset.luna);document.querySelectorAll('[data-luna]').forEach(x=>x.classList.toggle('active',x===b));if(b.dataset.luna==='breathe'||b.dataset.luna==='stretch'||b.dataset.luna==='tree'||b.dataset.luna==='relax')speak(msg)}));
  document.getElementById('luna-speak')?.addEventListener('click',()=>speak('سلام، من لونا هستم. امروز با مهربانی و بدون عجله تمرین می‌کنیم. هر حرکتی ناراحتت کرد، متوقفش کن.'));
  document.getElementById('luna-voice-toggle')?.addEventListener('click',()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert('تشخیص گفتار در این مرورگر پشتیبانی نمی‌شود.');return}const r=new SR();r.lang='fa-IR';r.onresult=e=>{const s=e.results[0][0].transcript;if(/نفس|تنفس|دم|بازدم/.test(s))lunaCommand('breathe');else if(/کشش|دست/.test(s))lunaCommand('stretch');else if(/تعادل|درخت/.test(s))lunaCommand('tree');else if(/استراحت|آرام/.test(s))lunaCommand('relax');else if(/توقف|بس/.test(s))lunaCommand('stop');else speak('می‌توانی بگویی تنفس، کشش، تعادل، استراحت یا توقف.')} ;r.start()});
  document.getElementById('voice-volume')?.addEventListener('input',e=>voiceVolume=+e.target.value/100);
  // generated rain ambience, no external audio asset required
  let audioCtx=null,rainSource=null,rainGain=null;
  document.getElementById('nature-toggle')?.addEventListener('click',async e=>{try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();if(rainSource){rainSource.stop();rainSource=null;e.target.textContent='🌧 پخش صدای باران';return}const buffer=audioCtx.createBuffer(1,audioCtx.sampleRate*2,audioCtx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.22;rainSource=audioCtx.createBufferSource();rainSource.buffer=buffer;rainSource.loop=true;const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=900;rainGain=audioCtx.createGain();rainGain.gain.value=(+(document.getElementById('nature-volume')?.value||35))/100*.12;rainSource.connect(filter).connect(rainGain).connect(audioCtx.destination);rainSource.start();e.target.textContent='⏸ توقف صدای باران'}catch{e.target.textContent='صدا در دسترس نیست'}});
  document.getElementById('nature-volume')?.addEventListener('input',e=>{if(rainGain)rainGain.gain.value=+e.target.value/100*.12});
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();sceneHint('اتصال گرافیکی قطع شد؛ صفحه را دوباره بارگذاری کن.');},false);
  renderer.domElement.addEventListener('webglcontextrestored',()=>{buildRoom(room);requestAnimationFrame(resize);},false);
  window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden&&window.speechSynthesis)window.speechSynthesis.cancel();else requestAnimationFrame(resize)});
  enter('library');animate();
  window.PurpleWorld = {
    enter,
    lunaCommand,
    setLunaVisible,
    speak,
    pose,
    getRoom: () => room
  };

  } catch (error) {
    console.error('PURPLE MOON 3D ERROR:', error);

    showSceneError(
      'ساخت محیط سه‌بعدی ناموفق بود: ' +
      (error?.message || String(error))
    );
  }

  function showSceneError(message) {
    document.querySelectorAll('.scene-shell').forEach(shell => {
      shell.innerHTML = `
        <div class="scene-fallback">
          <div class="scene-fallback-icon">🌙</div>
          <strong>جهان سه‌بعدی فعلاً در دسترس نیست</strong>
          <p>${message}</p>
          <button type="button" onclick="location.reload()">تلاش دوباره</button>
        </div>`;
    });
  }
})(); 
  showSceneError(
    'خطای واقعی: ' + details
  );
}

  function showSceneError(message){
    document.querySelectorAll('.scene-shell').forEach(shell=>{
      shell.innerHTML = `<div class="scene-fallback"><div class="scene-fallback-icon">🌙</div><strong>جهان سه‌بعدی فعلاً در دسترس نیست</strong><p>${message}</p><button type="button" onclick="location.reload()">تلاش دوباره</button></div>`;
    });
  }
})();
