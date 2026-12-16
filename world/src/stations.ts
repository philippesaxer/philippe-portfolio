import { fitCanvasText, wrapCanvasText } from '../../canvas-text.js';
import { t, format, isRTL } from '../../i18n.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { beats } from './data';
import { activeProjects, type ActiveProject } from './projects';
import { markerStorageKey, readMarkerInk, drawMarkerInk, type MarkerStroke } from './marker-ink';

const W=2048,H=1152;
type HitBox={x:number;y:number;w:number;h:number;action:()=>void};
const inside=(x:number,y:number,b:HitBox)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
function panel(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,fill:string,r=24) {
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function label(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,size:number,color:string,weight='500',translate=true,maxWidth=W-x-40) {
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui';fitCanvasText(ctx,translate?t(text):text,x,y,maxWidth);
}
function clipped(text:string,max=35){return text.length>max?text.slice(0,max-1)+'…':text;}
function display(scene:THREE.Scene,width:number,height:number,position:THREE.Vector3,rotationY:number) {
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const frame=new THREE.Mesh(new RoundedBoxGeometry(width+.12,height+.12,.11,4,.04),new THREE.MeshStandardMaterial({color:0x202d25,roughness:.48,metalness:.35}));
  frame.position.copy(position);frame.rotation.y=rotationY;frame.castShadow=true;scene.add(frame);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
  screen.position.copy(position).add(new THREE.Vector3(Math.sin(rotationY)*.061,0,Math.cos(rotationY)*.061));
  screen.rotation.y=rotationY;scene.add(screen);
  return {canvas,texture,screen,frame,ctx:canvas.getContext('2d')!};
}
function button(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,w:number,h:number,active=false,size=48) {
  panel(ctx,x,y,w,h,active?'#c7dfbd':'#315443',30);
  label(ctx,text,x+38,y+h*.64,size,active?'#14281c':'#f0f5ed','700',true,w-65);
}

export class BeatStation {
  mobile=matchMedia('(pointer: coarse)').matches;
  view:ReturnType<typeof display>;
  hits:HitBox[]=[];
  tracks:{title:string;url:string}[]=beats.map(item=>({...item}));
  index=0;
  localUrl:string|null=null;
  message='';
  constructor(scene:THREE.Scene,private audio:HTMLAudioElement,private upload:HTMLInputElement) {
    this.view=display(scene,1.65,.93,new THREE.Vector3(-4.88,1.88,0),Math.PI/2);
    const stem=new THREE.Mesh(new THREE.BoxGeometry(.20,.24,.11),new THREE.MeshStandardMaterial({color:0x26392d,metalness:.4,roughness:.5}));
    stem.position.set(-5.05,1.3,0);scene.add(stem);
    upload.addEventListener('change',()=>{
      const file=upload.files?.[0];if(!file)return;
      if(this.localUrl)URL.revokeObjectURL(this.localUrl);
      this.localUrl=URL.createObjectURL(file);
      this.tracks=[...beats.map(item=>({...item})),{title:file.name,url:this.localUrl}];
      this.index=this.tracks.length-1;this.audio.src=this.localUrl;this.play();
    });
    for(const event of ['play','pause','timeupdate','loadedmetadata','ended','error'])
      audio.addEventListener(event,()=>this.draw());
    this.draw();
  }
  play() {
    const track=this.tracks[this.index];
    if(!track){this.upload.click();return;}
    if(this.audio.src!==new URL(track.url,location.href).href)this.audio.src=track.url;
    if(this.audio.paused){void this.audio.play().then(()=>{this.message='';this.draw();}).catch(()=>{this.message='Wiedergabe nicht möglich';this.draw();});}
    else this.audio.pause();
    this.draw();
  }
  step(delta:number) {
    if(!this.tracks.length)return;
    this.index=(this.index+delta+this.tracks.length)%this.tracks.length;
    this.audio.src=this.tracks[this.index].url;
    void this.audio.play().catch(()=>{this.message='Wiedergabe nicht möglich';this.draw();});this.draw();
  }
  draw() {
    if(this.mobile){this.drawMobile();return;}
    const {ctx,texture}=this.view;
    ctx.fillStyle='#10251b';ctx.fillRect(0,0,W,H);
    panel(ctx,70,60,W-140,H-120,'#1b3929',46);
    label(ctx,'PHILIPPE SAXER / STUDIO',140,170,38,'#adccaa','700');
    label(ctx,'Beat Station',140,310,104,'#f0f4e9','700');
    const track=this.tracks[this.index];
    label(ctx,track?clipped(track.title,30):t('Noch keine Beats hinterlegt'),140,425,55,'#d2e3ce','600',false);
    label(ctx,track?(this.audio.paused?'PAUSIERT':'WIRD GESPIELT'):'Eigene Audiodatei direkt testen',140,500,37,'#aac3a6');
    panel(ctx,140,560,1768,10,'#557661',5);
    const pct=Number.isFinite(this.audio.duration)&&this.audio.duration>0?this.audio.currentTime/this.audio.duration:0;
    panel(ctx,140,560,Math.max(0,1768*pct),10,'#bfdfb2',5);
    button(ctx,'VORHERIG',140,665,420,110);
    button(ctx,this.audio.paused?'ABSPIELEN':'PAUSE',585,665,470,110,true);
    button(ctx,'NÄCHSTER',1080,665,420,110);
    button(ctx,'DATEI LADEN',140,835,620,100);
    label(ctx,this.message||'Dateien bleiben auf diesem Gerät',140,1050,34,'#b9cfb4');
    this.hits=[
      {x:140,y:665,w:420,h:110,action:()=>this.step(-1)},
      {x:585,y:665,w:470,h:110,action:()=>this.play()},
      {x:1080,y:665,w:420,h:110,action:()=>this.step(1)},
      {x:140,y:835,w:620,h:100,action:()=>this.upload.click()}
    ];
    texture.needsUpdate=true;
  }
  drawMobile(){
    const {ctx,texture}=this.view;
    ctx.fillStyle='#10251b';ctx.fillRect(0,0,W,H);panel(ctx,50,45,W-100,H-90,'#1b3929',42);
    label(ctx,'PHILIPPE SAXER / STUDIO',120,145,58,'#adccaa','700');
    label(ctx,'Beat Station',120,300,145,'#f0f4e9','700');
    const track=this.tracks[this.index];
    label(ctx,track?clipped(track.title,22):t('Noch keine Beats'),120,435,84,'#d2e3ce','600',false);
    label(ctx,track?(this.audio.paused?'PAUSIERT':'WIRD GESPIELT'):'Eigene Datei testen',120,525,62,'#aac3a6');
    panel(ctx,120,585,1808,12,'#557661',5);
    const pct=Number.isFinite(this.audio.duration)&&this.audio.duration>0?this.audio.currentTime/this.audio.duration:0;
    panel(ctx,120,585,Math.max(0,1808*pct),12,'#bfdfb2',5);
    button(ctx,'ZURÜCK',120,655,470,140,false,67);
    button(ctx,this.audio.paused?'PLAY':'PAUSE',615,655,560,140,true,76);
    button(ctx,'WEITER',1200,655,450,140,false,68);
    button(ctx,'DATEI LADEN',120,845,900,130,false,70);
    label(ctx,this.message||'Bleibt auf diesem Gerät',120,1080,48,'#b9cfb4');
    this.hits=[
      {x:120,y:655,w:470,h:140,action:()=>this.step(-1)},
      {x:615,y:655,w:560,h:140,action:()=>this.play()},
      {x:1200,y:655,w:450,h:140,action:()=>this.step(1)},
      {x:120,y:845,w:900,h:130,action:()=>this.upload.click()}
    ];
    texture.needsUpdate=true;
  }
  click(uv:THREE.Vector2){const b=this.hits.find(h=>inside(uv.x*W,(1-uv.y)*H,h));b?.action();return !!b;}
}

type Project = ActiveProject;
const currentProjects:Project[]=[...activeProjects,{title:t('Deine Ideen.'),detail:t('Eigene Zeichnung auf dem Projektboard.'),tag:'DEIN PLATZ AUF DEM BOARD'}];

// The notes are separate pieces of paper sitting in front of the board.
type BoardNote = { group:THREE.Group; body:THREE.Mesh; canvas:HTMLCanvasElement; texture:THREE.CanvasTexture };
export class ProjectBoard {
  mobile=matchMedia('(pointer: coarse)').matches;
  view:ReturnType<typeof display>;
  hits:HitBox[]=[];
  local:Project[]=[];
  ink:MarkerStroke[]=[];
  editing=false;
  page=0;
  notes:BoardNote[]=[];
  noteLayer=new THREE.Group();
  get pageSize(){return this.mobile?1:3;}
  constructor(scene:THREE.Scene,private input:HTMLInputElement) {
    this.view=display(scene,2.45,1.38,new THREE.Vector3(0,2.2,6.16),Math.PI);
    this.view.frame.material=new THREE.MeshStandardMaterial({color:0xc2cdc3,roughness:.75,metalness:.2});
    this.noteLayer.position.set(0,2.2,6.097);this.noteLayer.rotation.y=Math.PI;scene.add(this.noteLayer);
    for(let i=0;i<3;i++)this.notes.push(this.makeNote());
    this.load();
    window.addEventListener('pageshow',()=>{this.load();this.draw();});
    window.addEventListener('storage',event=>{if(event.key==='world-project-notes'||event.key===markerStorageKey){this.load();this.draw();}});
    input.addEventListener('input',()=>this.draw());
    input.addEventListener('keydown',event=>{
      if(!this.editing)return;
      event.stopPropagation();
      if(event.key==='Enter'){
        event.preventDefault();const title=input.value.trim().slice(0,60);
        if(title){this.local.push({title,detail:'Lokale Notiz auf diesem Gerät',tag:'LOKALE NOTIZ'});this.save();this.page=Math.floor((currentProjects.length+this.local.length-1)/this.pageSize);}
        this.editing=false;input.value='';input.blur();this.draw();
      }else if(event.key==='Escape'){event.preventDefault();this.editing=false;input.value='';input.blur();this.draw();}
    });
    this.draw();
  }
  makeNote():BoardNote {
    const group=new THREE.Group();this.noteLayer.add(group);
    const body=new THREE.Mesh(new RoundedBoxGeometry(1,1,.025,3,.012),new THREE.MeshStandardMaterial({color:0xb9caa8,roughness:.95}));
    body.position.z=.014;body.castShadow=true;body.receiveShadow=true;group.add(body);
    const canvas=document.createElement('canvas');
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(.985,.985),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
    face.position.z=.027;group.add(face);
    const pin=new THREE.Mesh(new THREE.SphereGeometry(.018,16,12),new THREE.MeshStandardMaterial({color:0x526e58,metalness:.4,roughness:.4}));
    pin.position.set(0,.456,.045);pin.scale.set(1,.85,.65);pin.castShadow=true;group.add(pin);
    return {group,body,canvas,texture};
  }
  load(){
    try {
      const stored=JSON.parse(localStorage.getItem('world-project-notes')||'[]');
      this.local=Array.isArray(stored)?stored.filter((x:any)=>typeof x?.title==='string').slice(0,20):[];
    } catch { this.local=[]; }
    try { this.ink=readMarkerInk(); } catch { this.ink=[]; }
  }
  save(){try{localStorage.setItem('world-project-notes',JSON.stringify(this.local));}catch{/* The board remains usable without storage. */}}
  beginEdit(){this.editing=true;this.input.value='';this.draw();this.input.focus();}
  wrap(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,lineHeight:number,maxLines:number) {
    wrapCanvasText(ctx,text,x,y,width,lineHeight,maxLines);
  }
  renderNote(note:BoardNote,item:Project,index:number,x:number,y:number,w:number,h:number) {
    const {group,body,canvas,texture}=note;
    group.visible=true;
    group.position.set((x+w/2-W/2)*2.45/W,(H/2-y-h/2)*1.38/H,0);
    group.scale.set(w*2.45/W,h*1.38/H,1);
    const backgrounds=['#fff0bc','#dcebd5','#f9dce5','#e6ebd9'];
    const color=backgrounds[index%backgrounds.length];
    (body.material as THREE.MeshStandardMaterial).color.set(color);
    canvas.width=this.mobile?1600:560;canvas.height=this.mobile?450:550;
    const c=canvas.getContext('2d')!;
    c.fillStyle=color;c.fillRect(0,0,canvas.width,canvas.height);
    const pad=this.mobile?70:42;
    c.fillStyle='#526b52';c.font='700 '+(this.mobile?54:25)+'px system-ui';
    fitCanvasText(c,t(item.tag||'LOKALE NOTIZ'),pad,this.mobile?82:80,canvas.width-pad*2);
    c.fillStyle='#20372b';c.font='700 '+(this.mobile?104:62)+'px system-ui';
    this.wrap(c,item.title,pad,this.mobile?195:165,canvas.width-pad*2,this.mobile?100:74,2);
    c.fillStyle='#3b5442';c.font='500 '+(this.mobile?70:42)+'px system-ui';
    if(item.tag!=='DEIN PLATZ AUF DEM BOARD')this.wrap(c,t(item.detail||'In Arbeit'),pad,this.mobile?300:310,canvas.width-pad*2,this.mobile?84:58,this.mobile?2:3);
    if(item.tag==='DEIN PLATZ AUF DEM BOARD')drawMarkerInk(c,canvas.width,canvas.height,this.ink);
    texture.needsUpdate=true;
  }
  draw() {
    const {ctx,texture}=this.view;
    ctx.fillStyle='#b8c6bb';ctx.fillRect(0,0,W,H);
    panel(ctx,45,40,W-90,H-80,'#e6eae4',30);
    ctx.fillStyle='#f6f6f1';ctx.fillRect(65,60,W-130,H-120);
    ctx.strokeStyle='#dbe4d9';ctx.lineWidth=2;
    for(let x=90;x<W-90;x+=48){ctx.beginPath();ctx.moveTo(x,70);ctx.lineTo(x,H-70);ctx.stroke();}
    for(let y=85;y<H-85;y+=48){ctx.beginPath();ctx.moveTo(75,y);ctx.lineTo(W-75,y);ctx.stroke();}
    const mobile=this.mobile;
    label(ctx,'PHILIPPE SAXER / WORK IN PROGRESS',mobile?270:115,140,mobile?48:38,'#6b876c','700');
    label(ctx,'Ideen, die weitergehen.',mobile?270:115,mobile?270:250,mobile?116:96,'#172d20','700');
    label(ctx,'PROJEKTE, GEDANKEN UND NEUE WEGE',mobile?275:120,mobile?335:310,mobile?42:30,'#6b816b','700');
    const items=[...currentProjects,...this.local];
    const pages=Math.max(1,Math.ceil(items.length/this.pageSize));this.page=Math.min(this.page,pages-1);
    const shown=items.slice(this.page*this.pageSize,(this.page+1)*this.pageSize);
    for(const note of this.notes)note.group.visible=false;
    if(!mobile){
      ctx.strokeStyle='#89b589';ctx.lineWidth=9;ctx.lineCap='round';
      for(let i=0;i<shown.length-1;i++){
        const x=400+i*615;ctx.beginPath();ctx.moveTo(x,365);ctx.bezierCurveTo(x+185,265,x+430,265,x+615,365);ctx.stroke();
      }
    }
    if(mobile){
      if(shown[0])this.renderNote(this.notes[0],shown[0],this.page,260,370,1528,420);
    }else{
      for(const [i,item] of shown.entries())this.renderNote(this.notes[i],item,this.page*3+i,110+i*615,350,580,490);
    }
    const y=mobile?800:890;
    if(this.editing){
      panel(ctx,mobile?270:110,y,mobile?1508:1828,mobile?125:100,'#b4c6ab',20);
      label(ctx,this.input.value?clipped(this.input.value,mobile?38:55):t('Projektnotiz eingeben und Enter drücken'),mobile?300:145,y+(mobile?80:65),mobile?58:40,'#203b28','600',false);
      this.hits=[];
    }else if(mobile){
      button(ctx,'+ NOTIZ',270,y,400,115,true,50);
      button(ctx,'LÖSCHEN',690,y,360,115,false,46);
      button(ctx,'ZURÜCK',1070,y,330,115,false,46);
      button(ctx,'WEITER',1420,y,355,115,false,46);
      this.hits=[
        {x:270,y,w:400,h:115,action:()=>this.beginEdit()},
        {x:690,y,w:360,h:115,action:()=>{if(this.local.length){this.local.pop();this.save();this.draw();}}},
        {x:1070,y,w:330,h:115,action:()=>{this.page=Math.max(0,this.page-1);this.draw();}},
        {x:1420,y,w:355,h:115,action:()=>{this.page=Math.min(pages-1,this.page+1);this.draw();}}
      ];
    }else{
      button(ctx,'+ LOKALE NOTIZ',110,y,555,100,true,41);
      button(ctx,'VORHERIGE',690,y,380,100,false,40);
      button(ctx,'NÄCHSTE',1095,y,360,100,false,40);
      button(ctx,'LETZTE LÖSCHEN',1480,y,455,100,false,38);
      this.hits=[
        {x:110,y,w:555,h:100,action:()=>this.beginEdit()},
        {x:690,y,w:380,h:100,action:()=>{this.page=Math.max(0,this.page-1);this.draw();}},
        {x:1095,y,w:360,h:100,action:()=>{this.page=Math.min(pages-1,this.page+1);this.draw();}},
        {x:1480,y,w:455,h:100,action:()=>{if(this.local.length){this.local.pop();this.save();this.draw();}}}
      ];
    }
    label(ctx,format('NOTIZEN BLEIBEN NUR IN DIESEM BROWSER  /  SEITE {0} VON {1}',this.page+1,pages),mobile?270:115,1065,mobile?36:28,'#6b816b','700');
    texture.needsUpdate=true;
  }
  click(uv:THREE.Vector2){const b=this.hits.find(h=>inside(uv.x*W,(1-uv.y)*H,h));b?.action();return !!b;}
}
