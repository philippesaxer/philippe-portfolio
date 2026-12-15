import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { beats } from '../world/src/data';

const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=byId<HTMLAudioElement>('audio'),playButton=byId<HTMLButtonElement>('play');
const progress=byId<HTMLInputElement>('progress'),volume=byId<HTMLInputElement>('volume');
const trackList=byId('track-list'),status=byId('player-status');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let current=0,audioContext:AudioContext|null=null,analyser:AnalyserNode|null=null,frequency:Uint8Array|null=null;
let updateScreen=()=>{};
const format=(seconds:number)=>Number.isFinite(seconds)?`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`:'0:00';
const rows=beats.map((beat,index)=>{
  const button=document.createElement('button');button.type='button';button.className='track';
  button.innerHTML=`<span class="track-number">${String(index+1).padStart(2,'0')}</span><span><strong></strong><small>Original Beat</small></span><span class="track-indicator" aria-hidden="true">▶</span>`;
  button.querySelector('strong')!.textContent=beat.title;
  button.setAttribute('aria-label',`${beat.title} abspielen`);
  button.addEventListener('click',()=>index===current?togglePlayback():selectTrack(index,true));trackList.append(button);return button;
});
function updatePlayer(){
  const playing=!audio.paused;
  byId('current-track').textContent=beats[current].title;
  byId('track-index').textContent=`${String(current+1).padStart(2,'0')} / ${String(beats.length).padStart(2,'0')}`;
  playButton.classList.toggle('is-playing',playing);playButton.setAttribute('aria-label',playing?'Beat pausieren':'Beat abspielen');
  rows.forEach((row,index)=>{
    if(index===current)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');
    row.setAttribute('aria-label',`${beats[index].title} ${index===current&&playing?'pausieren':'abspielen'}`);
    row.querySelector('.track-indicator')!.textContent=index===current&&playing?'Ⅱ':'▶';
  });
  byId('elapsed').textContent=format(audio.currentTime);byId('duration').textContent=format(audio.duration);
  progress.value=String(Number.isFinite(audio.duration)&&audio.duration>0?Math.round(audio.currentTime/audio.duration*1000):0);
  updateScreen();
}
function prepareAudio(){
  if(audioContext)return;
  try{
    audioContext=new AudioContext();analyser=audioContext.createAnalyser();analyser.fftSize=128;
    const source=audioContext.createMediaElementSource(audio);source.connect(analyser);analyser.connect(audioContext.destination);
    frequency=new Uint8Array(analyser.frequencyBinCount);
  }catch(error){console.warn('Audioanalyse nicht verfügbar:',error);audioContext=null;analyser=null;}
}
function startPlayback(){
  prepareAudio();if(audioContext?.state==='suspended')void audioContext.resume().catch(()=>{});
  void audio.play().catch(()=>{status.textContent='Der Beat konnte nicht abgespielt werden. Bitte versuche es erneut.';updatePlayer();});
}
function togglePlayback(){if(audio.paused)startPlayback();else audio.pause();}
function selectTrack(index:number,play=false){
  current=(index+beats.length)%beats.length;audio.src=beats[current].url;audio.load();
  status.textContent=`${beats[current].title} ausgewählt.`;updatePlayer();if(play)startPlayback();
}
playButton.addEventListener('click',togglePlayback);
byId('previous').addEventListener('click',()=>selectTrack(current-1,!audio.paused));
byId('next').addEventListener('click',()=>selectTrack(current+1,!audio.paused));
progress.addEventListener('input',()=>{if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=Number(progress.value)/1000*audio.duration;});
volume.addEventListener('input',()=>{audio.volume=Number(volume.value)/100;});audio.volume=.8;
for(const event of ['play','pause','timeupdate','loadedmetadata','durationchange','emptied'])audio.addEventListener(event,updatePlayer);
audio.addEventListener('error',()=>{status.textContent='Dieser Beat konnte nicht geladen werden.';});
audio.addEventListener('ended',()=>selectTrack(current+1,true));
selectTrack(0);

try {
  const canvas=byId<HTMLCanvasElement>('studio-canvas');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x122018);scene.fog=new THREE.Fog(0x122018,14,28);
  const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.05,60);
  scene.add(new THREE.HemisphereLight(0xe6f2dc,0x172018,1.7));
  const key=new THREE.DirectionalLight(0xffe1bb,3.1);key.position.set(-3,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:20});key.shadow.normalBias=.02;scene.add(key);
  const fill=new THREE.PointLight(0xb7e5b1,28,12,2);fill.position.set(4,3,-2);scene.add(fill);
  const rim=new THREE.PointLight(0xf7c992,18,9,2);rim.position.set(-4,2,-1);scene.add(rim);
  const material=(color:number,extra:Record<string,unknown>={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...extra});
  const charcoal=material(0x1d2823,{roughness:.55}),black=material(0x0d1511,{roughness:.48}),metal=material(0x8e9e94,{metalness:.72,roughness:.34});
  const ivory=material(0xe2e9dc,{roughness:.52}),accent=material(0xb7d9a7,{emissive:0x446f43,emissiveIntensity:.25});
  const woodCanvas=document.createElement('canvas');woodCanvas.width=1024;woodCanvas.height=512;const wc=woodCanvas.getContext('2d')!;
  wc.fillStyle='#725b46';wc.fillRect(0,0,1024,512);let seed=983;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  for(let i=0;i<700;i++){const y=rand()*512;wc.strokeStyle=i%3?'rgba(37,23,15,.10)':'rgba(230,202,160,.10)';wc.lineWidth=.4+rand()*1.8;wc.beginPath();wc.moveTo(0,y);wc.bezierCurveTo(340,y+rand()*8-4,700,y+rand()*8-4,1024,y+rand()*6-3);wc.stroke();}
  const woodTexture=new THREE.CanvasTexture(woodCanvas);woodTexture.colorSpace=THREE.SRGBColorSpace;woodTexture.anisotropy=8;
  const wood=material(0xffffff,{map:woodTexture,roughness:.82});
  const mesh=(parent:THREE.Object3D,geometry:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number)=>{
    const item=new THREE.Mesh(geometry,mat);item.position.set(x,y,z);item.castShadow=true;item.receiveShadow=true;parent.add(item);return item;
  };
  const box=(parent:THREE.Object3D,w:number,h:number,d:number,mat:THREE.Material,x:number,y:number,z:number,r=0)=>
    mesh(parent,r?new RoundedBoxGeometry(w,h,d,3,r):new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  const clickables:THREE.Object3D[]=[];
  const clickable=(obj:THREE.Object3D,kind:string,index?:number)=>{obj.userData.action=kind;obj.userData.index=index;clickables.push(obj);return obj;};

  // A physical desk, with the studio instruments resting on its surface.
  const floor=mesh(scene,new THREE.PlaneGeometry(60,60),material(0x18271d),0,-1.02,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
  const table=new THREE.Group();scene.add(table);
  box(table,6.1,.16,3.15,wood,0,-.08,0,.055);
  box(table,6.04,.055,3.09,material(0x473b2c),0,-.19,0,.02);
  for(const x of [-2.72,2.72])for(const z of [-1.2,1.2]){
    const leg=box(table,.12,.82,.12,metal,x,-.61,z,.025);leg.rotation.z=x<0?-.035:.035;
  }
  for(const z of [-1.2,1.2])box(table,5.5,.07,.07,charcoal,0,-.73,z,.02);

  // Laptop: aluminium body, individual keys, hinge and a live display.
  const laptop=new THREE.Group();laptop.position.set(0,.015,-.55);scene.add(laptop);
  clickable(box(laptop,1.62,.085,1.05,metal,0,.055,0,.045),'toggle');
  box(laptop,1.50,.012,.59,charcoal,0,.105,-.13,.025);
  const keyMat=material(0x24302a,{roughness:.5});
  for(let row=0;row<4;row++)for(let col=0;col<11;col++){
    box(laptop,.105,.016,.105,keyMat,-.655+col*.13,.121,-.34+row*.13,.012);
  }
  box(laptop,.48,.006,.22,material(0x64736a,{metalness:.4,roughness:.55}),0,.104,.37,.016);
  const hinge=new THREE.Group();hinge.position.set(0,.1,-.50);hinge.rotation.x=-.15;laptop.add(hinge);
  box(hinge,1.62,1.02,.07,metal,0,.51,0,.04);
  box(hinge,1.53,.93,.02,black,0,.51,.041,.022);
  const displayCanvas=document.createElement('canvas');displayCanvas.width=1024;displayCanvas.height=576;const dc=displayCanvas.getContext('2d')!;
  const displayTexture=new THREE.CanvasTexture(displayCanvas);displayTexture.colorSpace=THREE.SRGBColorSpace;displayTexture.anisotropy=8;
  const screen=mesh(hinge,new THREE.PlaneGeometry(1.43,.80),new THREE.MeshBasicMaterial({map:displayTexture,toneMapped:false}),0,.51,.053);
  screen.castShadow=false;clickable(screen,'toggle');
  mesh(hinge,new THREE.SphereGeometry(.009,12,8),accent,0,.976,.048);
  updateScreen=()=>{
    dc.fillStyle='#101f17';dc.fillRect(0,0,1024,576);dc.fillStyle='#8caf8d';dc.font='700 22px system-ui';dc.fillText('PHILIPPE SAXER  /  BEAT STUDIO',55,65);
    dc.fillStyle='#f0f4e9';dc.font='700 58px system-ui';dc.fillText(beats[current].title,55,165);
    dc.fillStyle='#abc9a5';dc.font='500 24px system-ui';dc.fillText(audio.paused?'READY TO PLAY':'NOW PLAYING',58,213);
    const t=audio.paused?0:performance.now()*.002;dc.fillStyle='#a7cca0';
    for(let i=0;i<60;i++){const height=20+Math.abs(Math.sin(i*.49+t))*45+Math.abs(Math.cos(i*.17-t*.7))*34;dc.fillRect(55+i*15,335-height/2,7,height);}
    dc.fillStyle='#365441';dc.fillRect(55,448,910,6);dc.fillStyle='#c4dfb8';dc.fillRect(55,448,Number.isFinite(audio.duration)&&audio.duration?910*audio.currentTime/audio.duration:0,6);
    dc.fillStyle='#b9cdb3';dc.font='500 20px system-ui';dc.fillText(`${String(current+1).padStart(2,'0')} / 06`,55,510);dc.fillText(format(audio.currentTime)+'  /  '+format(audio.duration),780,510);
    displayTexture.needsUpdate=true;
  };

  // Studio monitors with recessed woofers, tweeters and front-panel details.
  const speakers:THREE.Group[]=[];const woofers:THREE.Group[]=[];
  const speakerBody=material(0x27372d,{roughness:.6}),rubber=material(0x111a15,{roughness:.85}),coneMat=material(0x546b58,{roughness:.66});
  function addSpeaker(x:number){
    const group=new THREE.Group();group.position.set(x,.05,-.37);scene.add(group);speakers.push(group);
    clickable(box(group,.76,1.12,.65,speakerBody,0,.56,0,.065),'toggle');
    box(group,.68,1.02,.035,black,0,.56,.337,.04);
    const woofer=new THREE.Group();woofer.position.set(0,.43,.365);group.add(woofer);woofers.push(woofer);
    mesh(woofer,new THREE.CircleGeometry(.255,48),rubber,0,0,0);
    mesh(woofer,new THREE.CircleGeometry(.205,48),coneMat,0,0,.006);
    const surround=mesh(woofer,new THREE.TorusGeometry(.218,.023,12,48),rubber,0,0,.012);
    surround.castShadow=false;
    const cap=mesh(woofer,new THREE.SphereGeometry(.085,24,16),black,0,0,.018);cap.scale.z=.5;
    const tweeter=new THREE.Group();tweeter.position.set(0,.84,.37);group.add(tweeter);
    mesh(tweeter,new THREE.CircleGeometry(.096,32),rubber,0,0,0);
    const dome=mesh(tweeter,new THREE.SphereGeometry(.046,20,12),metal,0,0,.008);dome.scale.z=.35;
    for(const sx of [-1,1])for(const sy of [.12,.99]){const screw=mesh(group,new THREE.SphereGeometry(.009,10,8),metal,sx*.29,sy,.362);screw.scale.z=.3;}
    box(group,.08,.01,.006,accent,0,.105,.36,.004);
  }
  addSpeaker(-2.13);addSpeaker(2.13);

  // MIDI controller with playable keys, pads and knobs.
  const midi=new THREE.Group();midi.position.set(0,.02,.89);scene.add(midi);
  clickable(box(midi,2.65,.14,.79,charcoal,0,.07,0,.045),'toggle');
  box(midi,2.56,.018,.71,material(0x34473b),0,.147,0,.03);
  const keyWidth=.094,keyStart=-.48;
  for(let i=0;i<18;i++){
    const key=box(midi,keyWidth,.055,.49,ivory,keyStart+i*.098,.176,.08,.008);
    clickable(key,'track',i%beats.length);
  }
  for(let i=0;i<17;i++)if(![2,6,9,13,16].includes(i%18)){
    const key=box(midi,.057,.06,.29,black,keyStart+i*.098+.049,.211,-.02,.007);
    clickable(key,'track',i%beats.length);
  }
  const padColors=[0x678a6a,0x87a983,0xb1c7a0,0x759577];
  for(let row=0;row<2;row++)for(let col=0;col<4;col++){
    const pad=box(midi,.13,.025,.13,material(padColors[(col+row)%4],{emissive:0x304f35,emissiveIntensity:.3}),-1.13+col*.17,.17,-.12+row*.18,.018);
    clickable(pad,'track',(col+row*4)%beats.length);
  }
  for(let i=0;i<6;i++){
    const knob=mesh(midi,new THREE.CylinderGeometry(.035,.04,.05,18),black,-.96+i*.14,.18,-.32);
    clickable(knob,'toggle');
  }
  box(midi,.35,.008,.015,accent,-.98,.159,.30,.004);

  // Music notes are actual 3D shapes and only appear while a beat is playing.
  const notes:{group:THREE.Group;side:number;phase:number}[]=[];
  for(let side of [-1,1])for(let i=0;i<7;i++){
    const group=new THREE.Group();scene.add(group);const noteMat=material(i%2?0xc6e7b4:0xe4d1a1,{emissive:0x60835b,emissiveIntensity:.38,roughness:.38});
    const head=mesh(group,new THREE.SphereGeometry(.065,16,12),noteMat,0,0,0);head.scale.set(1,.65,.55);
    mesh(group,new THREE.CylinderGeometry(.012,.012,.30,10),noteMat,.05,.15,0);
    const bar=box(group,.14,.027,.026,noteMat,.105,.30,0,.01);bar.rotation.z=-.18;
    group.visible=false;notes.push({group,side,phase:i/7});
  }
  updateScreen();renderer.shadowMap.needsUpdate=true;
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let down:{x:number;y:number}|null=null;
  canvas.addEventListener('pointerdown',event=>{down={x:event.clientX,y:event.clientY};});
  canvas.addEventListener('pointerup',event=>{
    if(!down||Math.hypot(event.clientX-down.x,event.clientY-down.y)>8){down=null;return;}down=null;
    const r=canvas.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-((event.clientY-r.top)/r.height*2-1));
    camera.updateMatrixWorld();raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(clickables,false)[0]?.object;
    if(hit?.userData.action==='toggle')togglePlayback();else if(hit?.userData.action==='track')selectTrack(hit.userData.index,true);
  });
  function resize(){
    const mobile=innerWidth<760;camera.aspect=innerWidth/innerHeight;camera.fov=mobile?48:42;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1:1.5));renderer.setSize(innerWidth,innerHeight);
  }
  window.addEventListener('resize',resize);resize();
  const desktopViews=[
    {position:new THREE.Vector3(4.1,3.0,7.8),look:new THREE.Vector3(-1.05,.55,0)},
    {position:new THREE.Vector3(2.8,2.3,4.8),look:new THREE.Vector3(-.9,.65,-.15)},
    {position:new THREE.Vector3(4.1,3.0,7.0),look:new THREE.Vector3(-1,.55,.15)}
  ];
  const mobileViews=[
    {position:new THREE.Vector3(5.8,4.5,11.3),look:new THREE.Vector3(0,.55,0)},
    {position:new THREE.Vector3(4.6,3.5,9.3),look:new THREE.Vector3(0,.5,0)},
    {position:new THREE.Vector3(5.8,4.5,11.3),look:new THREE.Vector3(0,.55,0)}
  ];
  let smoothScroll=0,last=performance.now(),lastScreen=0;
  const look=new THREE.Vector3(),targetPosition=new THREE.Vector3();
  function animate(now:number){
    requestAnimationFrame(animate);if(document.hidden){last=now;return;}
    const dt=Math.min(.05,(now-last)/1000);last=now;
    const sections=[byId('start'),byId('studio'),byId('beats')];
    const tops=sections.map(section=>section.offsetTop);
    const scroll=window.scrollY;let section=scroll<tops[1]?0:1;
    const destination=section+Math.min(1,Math.max(0,(scroll-tops[section])/Math.max(1,tops[section+1]-tops[section])));
    smoothScroll+= (destination-smoothScroll)*(reduced?1:1-Math.exp(-5*dt));
    const views=innerWidth<760?mobileViews:desktopViews;const i=Math.min(1,Math.floor(smoothScroll)),t=THREE.MathUtils.clamp(smoothScroll-i,0,1);
    targetPosition.lerpVectors(views[i].position,views[i+1].position,t);look.lerpVectors(views[i].look,views[i+1].look,t);
    camera.position.copy(targetPosition);camera.lookAt(look);
    let pulse=.15;
    if(!audio.paused&&analyser&&frequency){analyser.getByteFrequencyData(frequency as Uint8Array<ArrayBuffer>);pulse=frequency.slice(0,12).reduce((sum,n)=>sum+n,0)/(12*255);}
    for(const woofer of woofers)woofer.scale.setScalar(1+(audio.paused?0:pulse*.045));
    for(const note of notes){
      note.group.visible=!audio.paused&&!reduced;
      if(note.group.visible){const life=(now*.00016+note.phase)%1;note.group.position.set(note.side*(2.13+.2+life*.55)+Math.sin(life*8+note.phase*9)*.13,1.05+life*1.75,-.2+Math.sin(life*5+note.phase*5)*.25);note.group.rotation.z=Math.sin(life*5)*.25;note.group.scale.setScalar(.55+Math.sin(life*Math.PI)*.6);}
    }
    if(!audio.paused&&now-lastScreen>140){lastScreen=now;updateScreen();}
    renderer.render(scene,camera);
  }
  requestAnimationFrame(animate);
} catch(error) {
  console.error('3D-Studio konnte nicht gestartet werden:',error);
  status.textContent='Die 3D-Ansicht ist nicht verfügbar. Die Beats können weiterhin abgespielt werden.';
}
