import * as THREE from 'three';
import { beats } from '../world/src/data';
import { createMusicStudio, type StudioAction } from '../world/src/music-studio';

const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=$<HTMLAudioElement>('audio'),play=$<HTMLButtonElement>('play');
const progress=$<HTMLInputElement>('progress'),volume=$<HTMLInputElement>('volume'),status=$('player-status');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let current=0,studio:ReturnType<typeof createMusicStudio>|null=null;
let audioContext:AudioContext|null=null,analyser:AnalyserNode|null=null,frequency:Uint8Array|null=null;
const controls=beats.map((beat,index)=>{
  const button=document.createElement('button');button.type='button';button.textContent=beat.title;
  button.addEventListener('click',()=>index===current?toggle():select(index,true));$('accessible-tracks').append(button);return button;
});
function draw(){studio?.draw({index:current,playing:!audio.paused,elapsed:audio.currentTime||0,duration:audio.duration||0,compact:innerWidth<innerHeight});}
function update(){
  play.textContent=audio.paused?'Beat abspielen':'Beat pausieren';
  controls.forEach((button,index)=>{if(index===current)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');});
  progress.value=String(Number.isFinite(audio.duration)&&audio.duration>0?Math.round(audio.currentTime/audio.duration*1000):0);draw();
}
function prepareAudio(){
  if(audioContext)return;
  try{audioContext=new AudioContext();analyser=audioContext.createAnalyser();analyser.fftSize=128;
    const source=audioContext.createMediaElementSource(audio);source.connect(analyser);analyser.connect(audioContext.destination);frequency=new Uint8Array(analyser.frequencyBinCount);
  }catch(error){console.warn('Audioanalyse nicht verfügbar:',error);audioContext=null;analyser=null;}
}
function start(){prepareAudio();if(audioContext?.state==='suspended')void audioContext.resume().catch(()=>{});
  void audio.play().catch(()=>{status.textContent='Der Beat konnte nicht abgespielt werden. Bitte versuche es erneut.';update();});}
function toggle(){if(audio.paused)start();else audio.pause();}
function select(index:number,autoplay=false){current=(index+beats.length)%beats.length;audio.src=beats[current].url;audio.load();status.textContent=beats[current].title+' ausgewählt.';update();if(autoplay)start();}
function act(action:StudioAction){
  if(action.kind==='track'){if(action.index===current)toggle();else select(action.index,true);}
  else if(action.kind==='toggle')toggle();
  else if(action.kind==='previous')select(current-1,!audio.paused);
  else if(action.kind==='next')select(current+1,!audio.paused);
  else if(action.kind==='seek'&&Number.isFinite(audio.duration))audio.currentTime=THREE.MathUtils.clamp(action.fraction,0,1)*audio.duration;
}
play.addEventListener('click',toggle);$('previous').addEventListener('click',()=>select(current-1,!audio.paused));$('next').addEventListener('click',()=>select(current+1,!audio.paused));
progress.addEventListener('input',()=>{if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=Number(progress.value)/1000*audio.duration;});
volume.addEventListener('input',()=>audio.volume=Number(volume.value)/100);audio.volume=.8;
for(const name of ['play','pause','timeupdate','loadedmetadata','durationchange','emptied'])audio.addEventListener(name,update);
audio.addEventListener('error',()=>{status.textContent='Dieser Beat konnte nicht geladen werden.';});
audio.addEventListener('ended',()=>select(current+1,true));select(0);

try{
  const canvas=$<HTMLCanvasElement>('studio-canvas');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x122018);scene.fog=new THREE.Fog(0x122018,14,28);
  const camera=new THREE.PerspectiveCamera(38,1,.05,60);
  scene.add(new THREE.HemisphereLight(0xe6f2dc,0x172018,1.7));
  const key=new THREE.DirectionalLight(0xffe1bb,3.1);key.position.set(-3,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:20});key.shadow.normalBias=.02;scene.add(key);
  const fill=new THREE.PointLight(0xb7e5b1,28,12,2);fill.position.set(4,3,-2);scene.add(fill);
  const rim=new THREE.PointLight(0xf7c992,18,9,2);rim.position.set(-4,2,-1);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({color:0x18271d,roughness:1}));floor.position.y=-1.02;floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  studio=createMusicStudio();scene.add(studio.root);draw();renderer.shadowMap.needsUpdate=true;
  const frames=[
    {p:new THREE.Vector3(0,.73,.90),l:new THREE.Vector3(0,.63,-1.12)},
    {p:new THREE.Vector3(0,2.65,1.34),l:new THREE.Vector3(0,.18,.89)},
    {p:new THREE.Vector3(2.18,1.9,3.15),l:new THREE.Vector3(2.18,1.35,-.34)}
  ];
  const sections=[$('laptop'),$('keyboard'),$('boxen')],links=[...document.querySelectorAll<HTMLAnchorElement>('[data-stop]')];
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let pointerStart:{x:number;y:number}|null=null;
  canvas.addEventListener('pointerdown',event=>{pointerStart={x:event.clientX,y:event.clientY};});
  canvas.addEventListener('pointerup',event=>{
    if(!pointerStart||Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)>10){pointerStart=null;return;}pointerStart=null;
    const rect=canvas.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height*2-1));
    camera.updateMatrixWorld();raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(studio!.clickables,false)[0];
    if(!hit)return;
    const kind=hit.object.userData.action;
    if(kind==='screen'&&hit.uv){const action=studio!.screenAction(hit.uv);if(action)act(action);}
    else if(kind==='track')select(hit.object.userData.index,true);
    else if(kind==='toggle')toggle();
  });
  function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?48:38;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,camera.aspect<1?1:1.5));renderer.setSize(innerWidth,innerHeight);draw();}
  window.addEventListener('resize',resize);resize();
  let smooth=0,last=performance.now(),lastDraw=0;const look=new THREE.Vector3(),position=new THREE.Vector3();
  function animate(now:number){
    requestAnimationFrame(animate);if(document.hidden){last=now;return;}
    const dt=Math.min(.05,(now-last)/1000);last=now;
    const tops=sections.map(section=>section.offsetTop),scroll=window.scrollY;
    const part=scroll<tops[1]?0:1;const target=part+THREE.MathUtils.clamp((scroll-tops[part])/Math.max(1,tops[part+1]-tops[part]),0,1);
    smooth+=(target-smooth)*(reduced?1:1-Math.exp(-5*dt));
    const index=Math.min(1,Math.floor(smooth));let t=THREE.MathUtils.clamp(smooth-index,0,1);t=t*t*(3-2*t);
    position.lerpVectors(frames[index].p,frames[index+1].p,t);look.lerpVectors(frames[index].l,frames[index+1].l,t);
    if(camera.aspect<1){const zoom=[1,1.28,1.05];const factor=Math.max(1,1.03/camera.aspect)*THREE.MathUtils.lerp(zoom[index],zoom[index+1],t);position.sub(look).multiplyScalar(factor).add(look);}
    camera.position.copy(position);camera.lookAt(look);
    const active=Math.round(smooth);links.forEach((link,i)=>{if(i===active)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');});
    const rail=$('rail-progress'),amount=(smooth/2*100)+'%';rail.style.height=innerWidth<=700?'100%':amount;rail.style.width=innerWidth<=700?amount:'100%';
    let pulse=.15;if(!audio.paused&&analyser&&frequency){analyser.getByteFrequencyData(frequency as Uint8Array<ArrayBuffer>);pulse=frequency.slice(0,12).reduce((sum,n)=>sum+n,0)/(12*255);}
    studio!.animate(now,!audio.paused,pulse,reduced);
    if(!audio.paused&&now-lastDraw>160){lastDraw=now;draw();}renderer.render(scene,camera);
  }
  requestAnimationFrame(animate);
}catch(error){console.error('3D-Studio konnte nicht gestartet werden:',error);document.body.classList.add('no-webgl');status.textContent='Die 3D-Ansicht ist nicht verfügbar. Die Beats können weiterhin abgespielt werden.';}
