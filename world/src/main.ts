import { translateDocument, t, format } from '../../i18n.js';
translateDocument();
import { gsap } from 'gsap';
import * as THREE from 'three';
import { Room } from './room';
import { FallScene } from './fall';
import { loadWorldModels } from './assets';
import { BALL_START, BALL_RADIUS, GOAL_HALF_WIDTH, GOAL_HEIGHT, FOOTBALL_OFFSET } from './football';
import { roomObjects, type StationId } from './data';

const $ = <T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=$<HTMLCanvasElement>('world');
const intro=$('intro'),welcome=$('welcome'),hud=$('hud'),settings=$('settings');
const interaction=$<HTMLButtonElement>('interact');
const beatAudio=$<HTMLAudioElement>('beat-audio');
const query=new URLSearchParams(location.search);
const touch=matchMedia('(pointer: coarse)').matches;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const routePart=location.pathname.split('/').filter(Boolean).pop();
if(routePart==='beats')location.replace('/beatmanager/');
const directStation: 'penalty'|'beats'|'board'|null =
  (routePart==='football'||routePart==='fussball')?'penalty':(routePart==='beats'||routePart==='beatmanager')?'beats':(routePart==='projects'||routePart==='whiteboard')?'board':null;
let room:Room;
try { room=new Room(canvas); } catch(error) { console.error(error);intro.hidden=true;$('error').hidden=false;throw error; }
room.camera.position.set(0,1.65,query.get('spawn')==='desk'||directStation?-.3:2.8);
room.camera.rotation.order='YXZ';
type State='intro'|'welcome'|'playing'|'panel'|'penalty'|'station'|'seated'|'transition';
let state:State='intro', assetsReady=false, waitingForAssets=false;
const useIntro=!directStation&&query.get('spawn')!=='desk'&&!reduced;
intro.dataset.mode=useIntro?'journey':'loading';
const fall=useIntro?new FallScene():null;
let fallReleased=false;
function releaseIntro(){if(fall&&!fallReleased){fall.dispose();fallReleased=true;}}
let introTime=0,introProgress=0,firstEntry=true;
let yaw=0,pitch=0,nearest:StationId|null=null,muted=false;
let activeStation:'beats'|'board'|null=null;
const stationReturn={position:new THREE.Vector3(),yaw:0,pitch:0,fov:75};
const sofaReturn={position:new THREE.Vector3(),yaw:0,pitch:0,fov:75};
const keys=new Set<string>(),touchKeys=new Set<string>();
const clock=new THREE.Clock(),raycaster=new THREE.Raycaster();
let lastStep=0,goals=0,attempts=0,streak=0;
const eyeHeight=1.65,jumpGravity=14.4;
let jumpHeight=0,jumpVelocity=0,landingDip=0,walkPhase=0,walkAmount=0;
function resetMovementAnimation(){
  jumpHeight=0;jumpVelocity=0;landingDip=0;walkPhase=0;walkAmount=0;
}
function jump(){
  if(state!=='playing'||jumpHeight>0||jumpVelocity!==0)return;
  jumpVelocity=reduced?2.6:4.2;
}
let flight:null|{elapsed:number;duration:number;velocity:THREE.Vector3;keeperTarget:number}=null;
let resetTimer:ReturnType<typeof setTimeout>|null=null;
const penaltyReturn={position:new THREE.Vector3(),yaw:0,pitch:0};
let audioContext:AudioContext|null=null;

void Promise.all([loadWorldModels(room,()=>{}),room.decorReady]).then(()=>{
  assetsReady=true;$('intro-load-status').textContent=t('WELT BEREIT');
  if(waitingForAssets)showWelcome();
}).catch(error=>{
  console.warn('Modelle konnten nicht vollständig geladen werden.',error);
  assetsReady=true;$('intro-load-status').textContent=t('WELT BEREIT');
  if(waitingForAssets)showWelcome();
});
function tone(frequency=260,duration=.09) {
  if(muted)return;
  try {
    audioContext||=new AudioContext();
    if(audioContext.state==='suspended')void audioContext.resume();
    const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
    oscillator.type='sine';oscillator.frequency.value=frequency;
    gain.gain.setValueAtTime(.035,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);
    oscillator.connect(gain);gain.connect(audioContext.destination);
    oscillator.start();oscillator.stop(audioContext.currentTime+duration);
  } catch { /* Audio is optional. */ }
}
function showWelcome() {
  if(state!=='intro'&&state!=='transition')return;
  if(!assetsReady){waitingForAssets=true;return;}
  releaseIntro();waitingForAssets=false;intro.hidden=true;$('portal-flash').hidden=true;
  room.camera.fov=75;room.camera.updateProjectionMatrix();
  if(directStation&&firstEntry){
    firstEntry=false;welcome.hidden=true;state='playing';
    if(directStation==='penalty')startPenalty();else enterStation(directStation);
    return;
  }
  welcome.hidden=false;state='welcome';
}
function landInRoom() {
  if(state!=='intro')return;
  releaseIntro();intro.hidden=true;state='transition';
  const flash=$('portal-flash');gsap.to(flash,{opacity:0,duration:.6,onComplete:()=>{flash.hidden=true;}});
  room.camera.position.set(0,4.65,2.8);room.camera.fov=98;room.camera.updateProjectionMatrix();pitch=-.24;
  const look={pitch:-.24};
  gsap.to(look,{pitch:0,duration:1.9,ease:'power2.out',onUpdate:()=>{pitch=look.pitch;}});
  gsap.to(room.camera,{fov:75,duration:1.9,ease:'power2.out',onUpdate:()=>room.camera.updateProjectionMatrix()});
  gsap.timeline({onComplete:showWelcome})
    .to(room.camera.position,{y:.45,duration:.7,ease:'power3.in'})
    .to(room.camera.position,{y:.38,duration:.13,ease:'power2.out'})
    .to(room.camera.position,{y:1.65,duration:1.05,ease:'power2.inOut'});
}
if(!useIntro)showWelcome();
$('skip').addEventListener('click',()=>{
  if(!assetsReady)intro.dataset.mode='loading';
  showWelcome();
});
if((window as Window & {__worldIntroSkip?:boolean}).__worldIntroSkip)showWelcome();
function lockPointer(){if(!touch&&document.pointerLockElement!==canvas)void canvas.requestPointerLock?.();}
function begin() {
  welcome.hidden=true;settings.hidden=true;tone(330);
  if(firstEntry&&directStation){
    firstEntry=false;state='playing';
    if(directStation==='penalty')startPenalty();else enterStation(directStation);
    return;
  }
  firstEntry=false;state='playing';hud.hidden=false;lockPointer();
}
$('start').addEventListener('click',begin);
$('resume').addEventListener('click',begin);
function openPanel(){
  state='panel';keys.clear();touchKeys.clear();document.exitPointerLock?.();settings.hidden=false;
}
$('settings-open').addEventListener('click',openPanel);
document.addEventListener('pointerlockchange',()=>{
  if(!touch&&state==='playing'&&document.pointerLockElement!==canvas)openPanel();
});
document.addEventListener('mousemove',event=>{
  if(state!=='playing'||document.pointerLockElement!==canvas)return;
  yaw-=event.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-event.movementY*.0022,-1.25,1.25);
});
function stationHit(event:PointerEvent) {
  if(state!=='station'||!activeStation)return;
  const bounds=canvas.getBoundingClientRect();
  const pointer=new THREE.Vector2((event.clientX-bounds.left)/bounds.width*2-1,-((event.clientY-bounds.top)/bounds.height*2-1));
  room.camera.rotation.set(pitch,yaw,0);room.camera.updateMatrixWorld();raycaster.setFromCamera(pointer,room.camera);
  const target=activeStation==='beats'?room.beats:room.board;
  const hit=raycaster.intersectObject(target.view.screen)[0];
  if(hit?.uv)target.click(hit.uv);
}
function tweenView(to:{position:THREE.Vector3;yaw:number;pitch:number;fov:number},done:()=>void){
  const view={yaw,pitch,fov:room.camera.fov};
  const shortest=yaw+Math.atan2(Math.sin(to.yaw-yaw),Math.cos(to.yaw-yaw));
  const duration=reduced?0:1.0;
  gsap.to(room.camera.position,{x:to.position.x,y:to.position.y,z:to.position.z,duration,ease:'power2.inOut'});
  gsap.to(view,{yaw:shortest,pitch:to.pitch,fov:to.fov,duration,ease:'power2.inOut',
    onUpdate:()=>{yaw=view.yaw;pitch=view.pitch;room.camera.rotation.set(pitch,yaw,0);room.camera.fov=view.fov;room.camera.updateProjectionMatrix();},
    onComplete:done});
}
function stationTarget(which:'beats'|'board'){
  const horizontal=2*Math.tan(55*Math.PI/360)*room.camera.aspect*(touch?.9:.78);
  const beatDistance=Math.max(1.45,1.65/horizontal);
  const boardDistance=Math.max(2.0,2.45/horizontal*(touch?.75:1));
  return which==='beats'
    ?{position:new THREE.Vector3(-4.819+beatDistance,1.88,0),yaw:Math.PI/2,pitch:0,fov:55}
    :{position:new THREE.Vector3(0,2.2,6.099-boardDistance),yaw:Math.PI,pitch:0,fov:55};
}
function enterStation(which:'beats'|'board'){
  if(which==='board'){location.href='/whiteboard/';return;}
  stationReturn.position.copy(room.camera.position);stationReturn.position.y=eyeHeight;stationReturn.yaw=yaw;stationReturn.pitch=pitch;stationReturn.fov=room.camera.fov;resetMovementAnimation();
  activeStation=which;state='transition';room.focusMode=true;keys.clear();touchKeys.clear();hud.hidden=true;document.exitPointerLock?.();
  const target=stationTarget(which);
  tweenView(target,()=>{
    state='station';$('station-ui').hidden=false;$('station-actions').hidden=false;
    $('station-label').textContent=t(which==='beats'?'BEAT-STATION':'PROJEKTBOARD');
    $('beat-play-action').hidden=which!=='beats';$('beat-file-action').hidden=which!=='beats';$('board-add-action').hidden=which!=='board';$('board-open').hidden=which!=='board';
    if(which==='beats')room.beats.draw();else room.board.draw();
  });
}
function closeStation(){
  if(!activeStation)return;
  state='transition';$('station-ui').hidden=true;$('station-actions').hidden=true;
  room.board.editing=false;$<HTMLInputElement>('project-input').blur();
  activeStation=null;lockPointer();
  tweenView({position:stationReturn.position,yaw:stationReturn.yaw,pitch:stationReturn.pitch,fov:stationReturn.fov},()=>{
    room.focusMode=false;state='playing';hud.hidden=false;
  });
}
$('station-back').addEventListener('click',closeStation);
$('beat-play-action').addEventListener('click',()=>room.beats.play());
$('beat-file-action').addEventListener('click',()=>$<HTMLInputElement>('beat-upload').click());
$('board-add-action').addEventListener('click',()=>room.board.beginEdit());

let lastTouch:{x:number;y:number}|null=null;
canvas.addEventListener('pointerdown',event=>{
  if(state==='seated'){lastTouch={x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);return;}
  if(state==='station'){event.preventDefault();stationHit(event);return;}
  if(state==='penalty'){event.preventDefault();if(!flight&&aimFromPointer(event))shootPenalty();return;}
  if(state!=='playing')return;
  if(touch)lastTouch={x:event.clientX,y:event.clientY};
  else if(document.pointerLockElement===canvas)interact();else lockPointer();
});
canvas.addEventListener('pointermove',event=>{
  if(state==='seated'&&lastTouch){yaw-=(event.clientX-lastTouch.x)*.006;pitch=THREE.MathUtils.clamp(pitch-(event.clientY-lastTouch.y)*.006,-1.0,1.0);lastTouch={x:event.clientX,y:event.clientY};return;}
  if(state==='penalty'&&!touch&&!flight){aimFromPointer(event);return;}
  if(!touch||!lastTouch||state!=='playing')return;
  yaw-=(event.clientX-lastTouch.x)*.006;
  pitch=THREE.MathUtils.clamp(pitch-(event.clientY-lastTouch.y)*.006,-1.25,1.25);
  lastTouch={x:event.clientX,y:event.clientY};
});
window.addEventListener('pointerup',()=>{lastTouch=null;});
document.querySelectorAll<HTMLButtonElement>('[data-move]').forEach(button=>{
  const key=button.dataset.move!;
  button.addEventListener('pointerdown',event=>{event.preventDefault();touchKeys.add(key);button.setPointerCapture(event.pointerId);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,()=>touchKeys.delete(key));
});
$('jump').addEventListener('click',jump);
window.addEventListener('keydown',event=>{
  if(state==='seated'){if(['KeyE','Space','Escape'].includes(event.code)){event.preventDefault();standUp();}return;}
  if(state==='station'){
    if(event.key==='Escape'){event.preventDefault();closeStation();return;}
    if(activeStation==='beats'){
      if(event.code==='Space'){event.preventDefault();room.beats.play();}
      if(event.code==='ArrowLeft'){event.preventDefault();room.beats.step(-1);}
      if(event.code==='ArrowRight'){event.preventDefault();room.beats.step(1);}
      if(event.code==='KeyF'){event.preventDefault();$<HTMLInputElement>('beat-upload').click();}
    }else if(activeStation==='board'&&event.code==='KeyN'&&!room.board.editing){event.preventDefault();room.board.beginEdit();}
    return;
  }
  if(state==='penalty'){
    if(event.key==='Escape'){event.preventDefault();closePenalty();return;}
    if((event.target as HTMLElement)?.closest('button') && ['Space','Enter'].includes(event.code))return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'].includes(event.code)){
      event.preventDefault();
      if(event.code==='Space'||event.code==='Enter')shootPenalty();
      else if(!flight){
        if(event.code==='ArrowLeft')aimZ=Math.max(-1.4,aimZ-.12);
        if(event.code==='ArrowRight')aimZ=Math.min(1.4,aimZ+.12);
        if(event.code==='ArrowUp')aimY=Math.min(1.86,aimY+.10);
        if(event.code==='ArrowDown')aimY=Math.max(.23,aimY-.10);
        updateAim();
      }
    }
    return;
  }
  if(state!=='playing')return;
  if(event.code==='Space'){
    if(document.pointerLockElement!==canvas&&(event.target as HTMLElement)?.closest('button'))return;
    event.preventDefault();if(!event.repeat)jump();return;
  }
  if(event.code==='KeyE'){event.preventDefault();interact();}
  if(event.code==='Escape'){event.preventDefault();openPanel();return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(event.code))event.preventDefault();
  keys.add(event.code);
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>{keys.clear();touchKeys.clear();});
interaction.addEventListener('click',interact);
function interact(){
  if(state!=='playing'||!nearest)return;
  tone(420);
  if(nearest==='desk'){
    state='transition';document.exitPointerLock?.();hud.hidden=true;
    const destination=new URL('/',location.origin);destination.searchParams.set('mode','game');
    gsap.to(room.camera.position,{x:-.25,y:1.95,z:-4.75,duration:reduced?0:1.15,ease:'power2.inOut',onComplete:()=>{location.href=destination.href;}});
  }else if(nearest==='penalty')startPenalty();
  else if(nearest==='beats')location.href='/beatmanager/';
  else if(nearest==='sofa')sitDown();
  else enterStation(nearest);
}
function sitDown(){
  if(state!=='playing')return;
  sofaReturn.position.copy(room.camera.position);sofaReturn.position.y=eyeHeight;sofaReturn.yaw=yaw;sofaReturn.pitch=pitch;sofaReturn.fov=room.camera.fov;resetMovementAnimation();
  state='transition';keys.clear();touchKeys.clear();hud.hidden=true;document.exitPointerLock?.();
  const duration=reduced?0:.65,view={yaw,pitch};
  const facing=yaw+Math.atan2(Math.sin(-yaw),Math.cos(-yaw));
  gsap.to(room.camera.position,{x:3.55,z:5.32,duration,ease:'power2.inOut'});
  gsap.to(view,{yaw:facing,pitch:0,duration,ease:'power2.inOut',onUpdate:()=>{yaw=view.yaw;pitch=view.pitch;}});
  gsap.timeline({onComplete:()=>{state='seated';$('sofa-ui').hidden=false;}})
    .to(room.camera.position,{y:1.04,duration,ease:'power2.inOut'})
    .to(room.camera.position,{y:1.20,duration:reduced?0:.22,ease:'power2.out'});
}
function standUp(){
  if(state!=='seated')return;
  state='transition';$('sofa-ui').hidden=true;keys.clear();touchKeys.clear();lockPointer();
  const duration=reduced?0:.68,view={yaw,pitch};
  const facing=yaw+Math.atan2(Math.sin(sofaReturn.yaw-yaw),Math.cos(sofaReturn.yaw-yaw));
  gsap.to(room.camera.position,{x:sofaReturn.position.x,z:sofaReturn.position.z,duration,ease:'power2.inOut'});
  gsap.to(view,{yaw:facing,pitch:sofaReturn.pitch,duration,ease:'power2.inOut',onUpdate:()=>{yaw=view.yaw;pitch=view.pitch;}});
  gsap.timeline({onComplete:()=>{state='playing';hud.hidden=false;nearest=null;}})
    .to(room.camera.position,{y:1.45,duration:reduced?0:.28,ease:'power2.out'})
    .to(room.camera.position,{y:sofaReturn.position.y,duration:reduced?0:.4,ease:'power2.inOut'});
}
$('sofa-stand').addEventListener('click',standUp);
const quality=$<HTMLSelectElement>('quality');
quality.value=touch?'performance':'high';room.setQuality(quality.value);
quality.addEventListener('change',()=>room.setQuality(quality.value));
$('sound-toggle').addEventListener('click',()=>{muted=!muted;beatAudio.muted=muted;$('sound-toggle').textContent=t(muted?'Ton: aus':'Ton: an');});

$('penalty-help').textContent=t(touch?'Tippe auf das Tor, um zu schiessen.':'Klicke ins Tor. Pfeiltasten und Leertaste funktionieren ebenfalls.');
const goalPlane=new THREE.Plane(new THREE.Vector3(-1,0,0),5.87+FOOTBALL_OFFSET);
const gravity=9.81;
let aimZ=0,aimY=1.05,shotReady=true;


function updateAim(){room.football.aim(aimZ,aimY);}
function aimFromPointer(event:PointerEvent):boolean{
  if(state!=='penalty'||flight||!shotReady)return false;
  const bounds=canvas.getBoundingClientRect();
  const point=new THREE.Vector2((event.clientX-bounds.left)/bounds.width*2-1,-((event.clientY-bounds.top)/bounds.height*2-1));
  room.camera.rotation.set(pitch,yaw,0);room.camera.updateMatrixWorld();
  raycaster.setFromCamera(point,room.camera);
  const hit=raycaster.ray.intersectPlane(goalPlane,new THREE.Vector3());
  if(!hit||Math.abs(hit.z)>GOAL_HALF_WIDTH||hit.y<0||hit.y>GOAL_HEIGHT)return false;
  aimZ=THREE.MathUtils.clamp(hit.z,-1.4,1.4);
  aimY=THREE.MathUtils.clamp(hit.y,.23,1.86);
  updateAim();return true;
}
function startPenalty(){
  penaltyReturn.position.copy(room.camera.position);penaltyReturn.position.y=eyeHeight;penaltyReturn.yaw=yaw;penaltyReturn.pitch=pitch;resetMovementAnimation();
  state='penalty';keys.clear();touchKeys.clear();document.exitPointerLock?.();hud.hidden=true;$('penalty').hidden=false;
  room.camera.position.set(1.10+FOOTBALL_OFFSET,1.65,0);yaw=-Math.PI/2;pitch=-.19;
  room.camera.rotation.set(pitch,yaw,0);room.camera.updateMatrixWorld();
  if(resetTimer)clearTimeout(resetTimer);
  gsap.killTweensOf(room.football.ball.position);
  room.football.reset();room.football.marker.visible=true;
  aimZ=0;aimY=1.05;updateAim();flight=null;shotReady=true;
  $('penalty-status').textContent=t('Wähle dein Ziel.');
}
function closePenalty(){
  if(resetTimer)clearTimeout(resetTimer);
  flight=null;gsap.killTweensOf(room.football.ball.position);
  room.football.reset();room.football.marker.visible=false;
  $('penalty').hidden=true;
  room.camera.position.copy(penaltyReturn.position);yaw=penaltyReturn.yaw;pitch=penaltyReturn.pitch;
  begin();
}
$('penalty-close').addEventListener('click',closePenalty);
function shootPenalty(){
  if(flight||state!=='penalty'||!shotReady)return;
  const duration=.72,targetZ=aimZ,targetY=aimY;
  flight={elapsed:0,duration,
    velocity:new THREE.Vector3((room.football.goalX-BALL_START.x)/duration,
      (targetY-BALL_START.y+.5*gravity*duration*duration)/duration,targetZ/duration),
    keeperTarget:THREE.MathUtils.clamp(targetZ*.65+(Math.random()-.5)*1.2,-1.1,1.1)};
  room.football.marker.visible=false;shotReady=false;
  $('penalty-status').textContent=t('Der Ball fliegt …');tone(160,.15);
}
function outcomeSound(result:'goal'|'saved'|'miss'){
  if(muted)return;
  const notes=result==='goal'?[330,440,550]:result==='saved'?[180,130]:[180,145];
  notes.forEach((frequency,index)=>setTimeout(()=>tone(frequency,result==='goal' ? .16 : .12),index*100));
}
function finishShot(result:'goal'|'saved'|'miss'){
  attempts++;
  const details={goal:'Tor! Starker Schuss.',saved:'Der Torwart hält.',miss:'Knapp vorbei.'};
  room.football.celebrate(result,room.football.ball.position.clone());outcomeSound(result);
  if(result==='goal'){
    goals++;streak++;
    gsap.to(room.football.ball.position,{x:6.6,y:Math.max(.3,room.football.ball.position.y-.45),duration:.6,ease:'power2.out'});
  }else{
    streak=0;
    if(result==='saved')gsap.to(room.football.ball.position,{x:5.1,y:BALL_START.y,duration:.55,ease:'power2.out'});
    else gsap.to(room.football.ball.position,{x:5.1,y:BALL_START.y,duration:.8,ease:'power2.out'});
  }
  $('penalty-status').textContent=t(details[result]);
  $('score').textContent=format('TORE {0} / {1} · SERIE {2}',goals,attempts,streak);
  flight=null;
  resetTimer=setTimeout(()=>{
    if(state!=='penalty')return;
    room.football.reset();room.football.marker.visible=true;updateAim();shotReady=true;
    $('penalty-status').textContent=t('Wähle dein Ziel.');
  },1500);
}
function updatePenalty(dt:number){
  if(!flight)return;
  const shot=flight;shot.elapsed=Math.min(shot.elapsed+dt,shot.duration);
  const t=shot.elapsed,ball=room.football.ball;
  ball.position.set(BALL_START.x+shot.velocity.x*t,
    BALL_START.y+shot.velocity.y*t-.5*gravity*t*t,BALL_START.z+shot.velocity.z*t);
  ball.rotation.z-=dt*12;ball.rotation.x+=dt*5;
  const keeper=room.football.keeper;
  keeper.position.z=THREE.MathUtils.damp(keeper.position.z,shot.keeperTarget,5,dt);
  const dive=Math.min(1,Math.abs(shot.keeperTarget)/.75)*Math.sin(t/shot.duration*Math.PI*.8);
  keeper.rotation.x=Math.sign(shot.keeperTarget)*dive*.85;
  keeper.position.y=.05+Math.abs(Math.sin(keeper.rotation.x))*.24;
  room.football.pose(dive);
  if(ball.position.x>=5.76&&ball.position.x<room.football.goalX&&
     Math.abs(ball.position.z-(keeper.position.z+Math.sin(keeper.rotation.x)*Math.min(Math.max(ball.position.y-keeper.position.y,0),1.3)))<.42&&
     ball.position.y<1.72&&ball.position.y>.10){finishShot('saved');return;}
  if(t>=shot.duration){
    const inside=Math.abs(ball.position.z)+BALL_RADIUS<GOAL_HALF_WIDTH&&
      ball.position.y-BALL_RADIUS>=0&&ball.position.y+BALL_RADIUS<GOAL_HEIGHT;
    finishShot(inside?'goal':'miss');
  }
}
function move(dt: number, time: number) {
  const forward = Number(keys.has('KeyW') || keys.has('ArrowUp') || touchKeys.has('forward')) - Number(keys.has('KeyS') || keys.has('ArrowDown') || touchKeys.has('back'));
  const side = Number(keys.has('KeyD') || keys.has('ArrowRight') || touchKeys.has('right')) - Number(keys.has('KeyA') || keys.has('ArrowLeft') || touchKeys.has('left'));
  const length = Math.hypot(forward, side) || 1;
  const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * side) / length * dt * 2.7;
  const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * side) / length * dt * 2.7;
  const collides = (x: number, z: number) => Math.abs(x) > 5.85 || Math.abs(z) > 6.05 || (Math.abs(x) < 2.55 && z < -2.6) || (x < -4.35 && z > -1.8 && z < 1.8) || (x > 4.9 && Math.abs(z) < 1.9) || (x < -4.88 && z > 2.5 && z < 5.5) || (x > 2.05 && x < 5.05 && z > 4.78) || Math.hypot(x - 5.5, z + 4.6) < .62 || Math.hypot(x + 5.5, z + 4.75) < .56;
  const p = room.camera.position;
  const oldX=p.x,oldZ=p.z;
  if (!collides(p.x + dx, p.z)) p.x += dx;
  if (!collides(p.x, p.z + dz)) p.z += dz;
  const moving=Math.hypot(p.x-oldX,p.z-oldZ)>0.00001;
  if(jumpVelocity!==0||jumpHeight>0){
    jumpHeight+=jumpVelocity*dt-.5*jumpGravity*dt*dt;
    jumpVelocity-=jumpGravity*dt;
    if(jumpHeight<=0){jumpHeight=0;jumpVelocity=0;landingDip=reduced?0:.045;tone(85,.045);}
  }
  landingDip=THREE.MathUtils.damp(landingDip,0,12,dt);
  const walking=moving&&jumpHeight===0&&jumpVelocity===0&&!reduced;
  walkAmount=THREE.MathUtils.damp(walkAmount,walking?1:0,10,dt);
  if(walking)walkPhase+=dt*10;
  p.y=eyeHeight+jumpHeight-landingDip+Math.sin(walkPhase)*.025*walkAmount;
  if(moving&&jumpHeight===0&&jumpVelocity===0&&time-lastStep>.48){tone(65,.035);lastStep=time;}
}
function animate(){
  requestAnimationFrame(animate);
  const elapsed=clock.getDelta(),dt=Math.min(elapsed,.05),time=clock.elapsedTime;
  if(state==='intro'&&fall){
    if(waitingForAssets)return;
    introTime+=Math.min(elapsed,.12);
    introProgress=Math.min(assetsReady?1:.88,introTime/6.2);
    const flash=$('portal-flash');
    if(introProgress>.87){flash.hidden=false;flash.style.opacity=String(THREE.MathUtils.clamp((introProgress-.87)/.13,0,1));}
    fall.render(room.renderer,introProgress,time,room.scene,assetsReady);
    if(introProgress>=1&&assetsReady)landInRoom();
    return;
  }
  if(state==='playing'){
    move(dt,time);
    const candidate=roomObjects.map(object=>({...object,distance:Math.hypot(room.camera.position.x-object.x,room.camera.position.z-object.z)}))
      .filter(object=>object.distance<object.radius).sort((a,b)=>a.distance-b.distance)[0];
    nearest=candidate?.id||null;interaction.hidden=!candidate;
    if(candidate)interaction.textContent=(touch?'':'[ E ]  ')+t(candidate.label);
  }
  if(state==='penalty')updatePenalty(dt);
  room.football.update(dt);
  room.camera.rotation.set(pitch,yaw,0);
  room.render();
}
window.addEventListener('resize',()=>{
  room.resize();fall?.resize();
  if(state==='station'&&activeStation){
    const target=stationTarget(activeStation);
    room.camera.position.copy(target.position);yaw=target.yaw;pitch=target.pitch;
    room.camera.fov=target.fov;room.camera.updateProjectionMatrix();
  }
});
animate();
