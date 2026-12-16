import { fitCanvasText } from '../../canvas-text.js';
import { t } from '../../i18n.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { beats } from './data';
import { pianoNotes, drumPads } from './midi';

export type StudioState={index:number;playing:boolean;elapsed:number;duration:number;compact:boolean;preview?:boolean};
export type StudioAction={kind:'track';index:number}|{kind:'toggle'|'previous'|'next'}|{kind:'seek';fraction:number};

// One model is shared by the room and the scrollable studio.
export function createMusicStudio(legHeight=.82) {
  const root=new THREE.Group();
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
  const clickable=(obj:THREE.Object3D,kind:string,index?:number)=>{obj.userData.action=kind;obj.userData.index=index;obj.userData.baseY=obj.position.y;clickables.push(obj);return obj;};

  // A physical desk, with the studio instruments resting on its surface.
  const table=new THREE.Group();root.add(table);
  box(table,6.1,.16,3.15,wood,0,-.08,0,.055);
  box(table,6.04,.055,3.09,material(0x473b2c),0,-.19,0,.02);
  for(const x of [-2.72,2.72])for(const z of [-1.2,1.2]){
    const leg=box(table,.12,legHeight,.12,metal,x,-.20-legHeight/2,z,.025);leg.rotation.z=x<0?-.035:.035;
  }
  for(const z of [-1.2,1.2])box(table,5.5,.07,.07,charcoal,0,-.20-legHeight+.29,z,.02);

  // Laptop: aluminium body, individual keys, hinge and a live display.
  const laptop=new THREE.Group();laptop.position.set(0,.015,-.55);root.add(laptop);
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
  const displayCanvas=document.createElement('canvas');displayCanvas.width=2048;displayCanvas.height=1152;const dc=displayCanvas.getContext('2d')!;
  const displayTexture=new THREE.CanvasTexture(displayCanvas);displayTexture.colorSpace=THREE.SRGBColorSpace;displayTexture.anisotropy=8;
  const screen=mesh(hinge,new THREE.PlaneGeometry(1.43,.80),new THREE.MeshBasicMaterial({map:displayTexture,toneMapped:false}),0,.51,.053);
  screen.castShadow=false;clickable(screen,'screen');
  mesh(hinge,new THREE.SphereGeometry(.009,12,8),accent,0,.976,.048);

  // Studio monitors with recessed woofers, tweeters and front-panel details.
  const speakers:THREE.Group[]=[];const woofers:THREE.Group[]=[];
  const speakerBody=material(0x27372d,{roughness:.6}),rubber=material(0x111a15,{roughness:.85}),coneMat=material(0x546b58,{roughness:.66});
  function addSpeaker(x:number){
    const group=new THREE.Group();group.position.set(x,.05,-.37);root.add(group);speakers.push(group);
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

  // MIDI controller: each key is a semitone and each pad is its own drum.
  const midi=new THREE.Group();midi.position.set(0,.02,.89);root.add(midi);
  box(midi,2.65,.14,.79,charcoal,0,.07,0,.045);
  box(midi,2.56,.018,.71,material(0x34473b),0,.147,0,.03);
  const keyWidth=.094,keyStart=-.48,pianoKeys=new Map<number,THREE.Object3D>(),pads:THREE.Object3D[]=[];
  for(let i=0;i<pianoNotes.length;i++){
    const key=box(midi,keyWidth,.055,.49,ivory,keyStart+i*.098,.176,.08,.008);
    clickable(key,'piano',pianoNotes[i]);pianoKeys.set(pianoNotes[i],key);
  }
  for(let i=0;i<pianoNotes.length-1;i++)if(pianoNotes[i+1]-pianoNotes[i]===2){
    const key=box(midi,.057,.06,.29,black,keyStart+i*.098+.049,.211,-.02,.007);
    clickable(key,'piano',pianoNotes[i]+1);pianoKeys.set(pianoNotes[i]+1,key);
  }
  const padColors=[0x678a6a,0x87a983,0xb1c7a0,0x759577];
  const padLabels=['KICK','SNARE','HI-HAT','OPEN','CLAP','TOM L','TOM H','RIM'];
  for(let row=0;row<2;row++)for(let col=0;col<4;col++){
    const index=col+row*4;
    const pad=box(midi,.13,.025,.13,material(padColors[(col+row)%4],{emissive:0x304f35,emissiveIntensity:.3}),-1.13+col*.17,.17,-.12+row*.18,.018);
    clickable(pad,'pad',index);pad.userData.label=drumPads[index];pads.push(pad);
    const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=256;
    const labelContext=labelCanvas.getContext('2d')!;labelContext.fillStyle='#20392a';labelContext.font='bold 38px system-ui';labelContext.textAlign='center';labelContext.textBaseline='middle';labelContext.fillText(padLabels[index],128,128);
    const labelTexture=new THREE.CanvasTexture(labelCanvas);labelTexture.colorSpace=THREE.SRGBColorSpace;
    const label=new THREE.Mesh(new THREE.PlaneGeometry(.12,.12),new THREE.MeshBasicMaterial({map:labelTexture,transparent:true,depthWrite:false,toneMapped:false}));
    label.rotation.x=-Math.PI/2;label.position.y=.014;pad.add(label);
  }
  for(let i=0;i<6;i++)mesh(midi,new THREE.CylinderGeometry(.035,.04,.05,18),black,-.96+i*.14,.18,-.32);
  box(midi,.35,.008,.015,accent,-.98,.159,.30,.004);

  // Music notes are actual 3D shapes and only appear while a beat is playing.
  const notes:{group:THREE.Group;side:number;phase:number}[]=[];
  for(let side of [-1,1])for(let i=0;i<7;i++){
    const group=new THREE.Group();root.add(group);const noteMat=material(i%2?0xc6e7b4:0xe4d1a1,{emissive:0x60835b,emissiveIntensity:.38,roughness:.38});
    const head=mesh(group,new THREE.SphereGeometry(.065,16,12),noteMat,0,0,0);head.scale.set(1,.65,.55);
    mesh(group,new THREE.CylinderGeometry(.012,.012,.30,10),noteMat,.05,.15,0);
    const bar=box(group,.14,.027,.026,noteMat,.105,.30,0,.01);bar.rotation.z=-.18;
    group.visible=false;notes.push({group,side,phase:i/7});
  }

  let compactLayout=false;
  function draw(state:StudioState) {
    compactLayout=state.compact;
    const W=displayCanvas.width,H=displayCanvas.height;
    dc.fillStyle='#14281d';dc.fillRect(0,0,W,H);
    if(state.compact){
      dc.fillStyle='#b5d0ad';dc.font='700 58px system-ui';dc.fillText('PHILIPPE SAXER  /  BEAT STUDIO',90,135);
      dc.fillStyle='#f1f5ec';dc.font='700 128px system-ui';fitCanvasText(dc,t('Meine Beats'),90,290,1870);
      dc.fillStyle='#a7c9a2';dc.font='700 55px system-ui';dc.fillText('BEAT '+String(state.index+1).padStart(2,'0')+' / 06',95,400);
      dc.fillStyle='#f1f5ec';dc.font='700 154px system-ui';dc.fillText(beats[state.index].title,90,580);
      dc.fillStyle='#abcba2';const waveTime=state.playing?performance.now()*.0015:0;
      for(let i=0;i<35;i++){const h=20+Math.abs(Math.sin(i*.48+waveTime))*70;dc.fillRect(95+i*48,700-h/2,20,h);}
      const buttons=[{x:90,label:'ZURÜCK'},{x:725,label:state.playing?'PAUSE':'PLAY'},{x:1360,label:'WEITER'}];
      for(const [i,b] of buttons.entries()){
        dc.fillStyle=i===1?'#bedbb1':'#385d43';dc.beginPath();dc.roundRect(b.x,850,590,180,35);dc.fill();
        dc.fillStyle=i===1?'#173121':'#eef5e9';dc.font='700 72px system-ui';dc.textAlign='center';fitCanvasText(dc,t(b.label),b.x+295,962,530);
      }
      dc.textAlign='left';displayTexture.needsUpdate=true;return;
    }
    dc.fillStyle='#afcfa9';dc.font='700 30px system-ui';dc.fillText('PHILIPPE SAXER  /  BEAT STUDIO',80,88);
    dc.fillStyle='#f0f4e9';dc.font='700 84px system-ui';fitCanvasText(dc,t('Meine Beats'),80,195,1160);
    dc.fillStyle='#9dbda0';dc.font='500 30px system-ui';fitCanvasText(dc,t('Wähle einen Beat oder nutze die Steuerung.'),82,245,1160);
    for(let i=0;i<beats.length;i++){
      const y=280+i*104;
      dc.fillStyle=i===state.index?'#365943':'#203a2a';dc.beginPath();dc.roundRect(78,y,1170,86,14);dc.fill();
      dc.fillStyle='#a8c5a2';dc.font='700 30px system-ui';dc.fillText(String(i+1).padStart(2,'0'),110,y+54);
      dc.fillStyle='#f2f5ed';dc.font='700 43px system-ui';dc.fillText(beats[i].title,210,y+58);
      dc.fillStyle='#b8d5ac';dc.font='700 28px system-ui';dc.fillText(i===state.index&&state.playing?'PAUSE':'PLAY',1070,y+54);
    }
    dc.fillStyle='#294837';dc.beginPath();dc.roundRect(1300,280,670,610,25);dc.fill();
    dc.fillStyle='#b5d0ad';dc.font='700 27px system-ui';fitCanvasText(dc,t('AUSGEWÄHLT'),1350,345,560);
    dc.fillStyle='#f3f6ee';dc.font='700 62px system-ui';dc.fillText(beats[state.index].title,1350,430);
    dc.fillStyle='#a7cca0';const waveTime=state.playing?performance.now()*.0015:0;
    for(let i=0;i<30;i++){const h=18+Math.abs(Math.sin(i*.48+waveTime))*65+Math.abs(Math.cos(i*.19-waveTime))*28;dc.fillRect(1350+i*19,585-h/2,8,h);}
    dc.fillStyle='#779478';dc.font='500 26px system-ui';fitCanvasText(dc,t(state.playing?'WIRD GESPIELT':'BEREIT'),1350,685,560);
    dc.fillStyle='#496750';dc.fillRect(1350,755,570,10);
    dc.fillStyle='#c4dfb8';dc.fillRect(1350,755,state.duration>0?570*Math.max(0,Math.min(1,state.elapsed/state.duration)):0,10);
    const time=(n:number)=>Number.isFinite(n)?`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`:'0:00';
    dc.fillStyle='#c7dcc0';dc.font='500 26px system-ui';dc.fillText(time(state.elapsed),1350,815);dc.textAlign='right';dc.fillText(time(state.duration),1920,815);dc.textAlign='left';
    const buttons=[{x:1300,label:'ZURÜCK'},{x:1530,label:state.playing?'PAUSE':'PLAY'},{x:1760,label:'WEITER'}];
    for(const [i,b] of buttons.entries()){
      dc.fillStyle=i===1?'#bedbb1':'#385d43';dc.beginPath();dc.roundRect(b.x,920,210,115,24);dc.fill();
      dc.fillStyle=i===1?'#173121':'#eef5e9';dc.font='700 31px system-ui';dc.textAlign='center';fitCanvasText(dc,t(b.label),b.x+105,991,185);
    }
    dc.textAlign='left';dc.fillStyle='#adc6aa';dc.font='500 26px system-ui';fitCanvasText(dc,t(state.preview?'E / KLICK: BEAT-STUDIO ÖFFNEN':'Klicke oder tippe auf einen Beat.'),80,1050,1150);
    displayTexture.needsUpdate=true;
  }
  function screenAction(uv:THREE.Vector2):StudioAction|null {
    const x=uv.x*displayCanvas.width,y=(1-uv.y)*displayCanvas.height;
    if(compactLayout){
      if(y>=850&&y<=1030){if(x>=90&&x<680)return {kind:'previous'};if(x>=725&&x<1315)return {kind:'toggle'};if(x>=1360&&x<1950)return {kind:'next'};}
      return null;
    }
    if(x>=78&&x<=1248&&y>=280&&y<280+6*104){const row=Math.floor((y-280)/104);if((y-280)%104<86)return {kind:'track',index:row};}
    if(y>=725&&y<=830&&x>=1350&&x<=1920)return {kind:'seek',fraction:(x-1350)/570};
    if(y>=920&&y<=1035){if(x>=1300&&x<1510)return {kind:'previous'};if(x>=1530&&x<1740)return {kind:'toggle'};if(x>=1760&&x<1970)return {kind:'next'};}
    return null;
  }
  function animate(time:number,playing:boolean,pulse:number,reduced:boolean) {
    for(const woofer of woofers)woofer.scale.setScalar(1+(playing?pulse*.045:0));
    for(const note of notes){
      note.group.visible=playing&&!reduced;
      if(note.group.visible){const life=(time*.00016+note.phase)%1;note.group.position.set(note.side*(2.13+.08-life*.22)+Math.sin(life*8+note.phase*9)*.09,1.05+life*1.25,-.2+Math.sin(life*5+note.phase*5)*.25);note.group.rotation.z=Math.sin(life*5)*.25;note.group.scale.setScalar(.55+Math.sin(life*Math.PI)*.6);}
    }
  }
  const presses=new WeakMap<THREE.Object3D,number>();
  function setPressed(object:THREE.Object3D,pressed:boolean) {
    const count=Math.max(0,(presses.get(object)||0)+(pressed?1:-1));presses.set(object,count);
    object.position.y=object.userData.baseY-(count>0?.014:0);
    if(object.userData.action==='pad'&&object instanceof THREE.Mesh)(object.material as THREE.MeshStandardMaterial).emissiveIntensity=count>0?1:.3;
  }
  return {root,screen,clickables,pianoKeys,pads,setPressed,draw,screenAction,animate};
}
