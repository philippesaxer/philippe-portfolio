import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { beats } from './data';
import { activeProjects, type ActiveProject } from './projects';

const W=2048,H=1152;
type HitBox={x:number;y:number;w:number;h:number;action:()=>void};
const inside=(x:number,y:number,b:HitBox)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
function panel(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,fill:string,r=24) {
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function label(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,size:number,color:string,weight='500') {
  ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui';ctx.fillText(text,x,y);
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
  label(ctx,text,x+38,y+h*.64,size,active?'#14281c':'#f0f5ed','700');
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
    this.view=display(scene,1.65,.93,new THREE.Vector3(-5.18,1.88,-1),Math.PI/2);
    const stem=new THREE.Mesh(new THREE.BoxGeometry(.20,.24,.11),new THREE.MeshStandardMaterial({color:0x26392d,metalness:.4,roughness:.5}));
    stem.position.set(-5.35,1.3,-1);scene.add(stem);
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
    label(ctx,track?clipped(track.title,30):'Noch keine Beats hinterlegt',140,425,55,'#d2e3ce','600');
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
    label(ctx,track?clipped(track.title,22):'Noch keine Beats',120,435,84,'#d2e3ce','600');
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
const currentProjects=activeProjects;
export class ProjectBoard {
  mobile=matchMedia('(pointer: coarse)').matches;
  view:ReturnType<typeof display>;
  hits:HitBox[]=[];
  local:Project[]=[];
  editing=false;
  page=0;
  constructor(scene:THREE.Scene,private input:HTMLInputElement) {
    this.view=display(scene,2.45,1.38,new THREE.Vector3(0,2.2,6.16),Math.PI);
    this.view.frame.material=new THREE.MeshStandardMaterial({color:0xa9b3a1,roughness:.75,metalness:.2});
    try {
      const stored=JSON.parse(localStorage.getItem('world-project-notes')||'[]');
      if(Array.isArray(stored))this.local=stored.filter((x:any)=>typeof x?.title==='string').slice(0,20);
    } catch { this.local=[]; }
    input.addEventListener('input',()=>this.draw());
    input.addEventListener('keydown',event=>{
      if(!this.editing)return;
      event.stopPropagation();
      if(event.key==='Enter'){
        event.preventDefault();const title=input.value.trim().slice(0,60);
        if(title){this.local.push({title,detail:'Lokale Notiz auf diesem Gerät'});this.save();this.page=Math.floor((currentProjects.length+this.local.length-1)/(this.mobile?1:3));}
        this.editing=false;input.value='';input.blur();this.draw();
      }else if(event.key==='Escape'){event.preventDefault();this.editing=false;input.value='';input.blur();this.draw();}
    });
    this.draw();
  }
  save(){try{localStorage.setItem('world-project-notes',JSON.stringify(this.local));}catch{/* The board remains usable without storage. */}}
  beginEdit(){this.editing=true;this.input.value='';this.draw();this.input.focus();}
  draw() {
    if(this.mobile){this.drawMobile();return;}
    const {ctx,texture}=this.view;
    ctx.fillStyle='#e4e8dc';ctx.fillRect(0,0,W,H);
    panel(ctx,55,50,W-110,H-100,'#f6f7f0',35);
    label(ctx,'PHILIPPE SAXER / WORK IN PROGRESS',115,145,39,'#52715a','700');
    label(ctx,'Aktuelle Projekte',115,275,108,'#1a3525','700');
    label(ctx,'IDEEN, DIE GERADE WACHSEN',118,340,32,'#708775','700');
    const items=[...currentProjects,...this.local];
    const pages=Math.max(1,Math.ceil(items.length/3));this.page=Math.min(this.page,pages-1);
    for(const [i,item] of items.slice(this.page*3,this.page*3+3).entries()){
      const y=390+i*160;
      panel(ctx,110,y,1828,135,i%2?'#e3eadc':'#e9efe3',25);
      panel(ctx,135,y+25,18,85,'#86ad83',7);
      label(ctx,clipped(item.title,45),180,y+55,51,'#1b3726','700');
      label(ctx,clipped(item.detail||'In Arbeit',65),180,y+105,34,'#52705a');
      label(ctx,i+this.page*3<currentProjects.length?'IN ARBEIT':'LOKAL',1700,y+72,29,'#557b5c','700');
    }
    if(this.editing){
      panel(ctx,110,900,1828,95,'#d4e4d1',24);
      label(ctx,clipped(this.input.value||'Projektnotiz eingeben und Enter drücken',55),145,961,42,'#203b28','600');
    }else{
      button(ctx,'+ LOKALE NOTIZ',110,900,570,95,true);
      button(ctx,'VORHERIGE',710,900,365,95);
      button(ctx,'NÄCHSTE',1095,900,340,95);
      button(ctx,'LETZTE LÖSCHEN',1455,900,485,95);
    }
    label(ctx,'NOTIZEN BLEIBEN NUR IN DIESEM BROWSER  /  SEITE '+(this.page+1)+' VON '+pages,115,1065,28,'#6b8270','700');
    this.hits=this.editing?[]:[
      {x:110,y:900,w:570,h:95,action:()=>this.beginEdit()},
      {x:710,y:900,w:365,h:95,action:()=>{this.page=Math.max(0,this.page-1);this.draw();}},
      {x:1095,y:900,w:340,h:95,action:()=>{this.page=Math.min(pages-1,this.page+1);this.draw();}},
      {x:1455,y:900,w:485,h:95,action:()=>{if(this.local.length){this.local.pop();this.save();this.draw();}}}
    ];
    texture.needsUpdate=true;
  }
  drawMobile(){
    const {ctx,texture}=this.view;
    ctx.fillStyle='#e4e8dc';ctx.fillRect(0,0,W,H);panel(ctx,45,40,W-90,H-80,'#f6f7f0',35);
    label(ctx,'PHILIPPE SAXER / WORK IN PROGRESS',110,135,52,'#52715a','700');
    label(ctx,'Aktuelle Projekte',110,275,132,'#1a3525','700');
    label(ctx,'IDEEN, DIE GERADE WACHSEN',115,345,48,'#708775','700');
    const items=[...currentProjects,...this.local],pages=Math.max(1,items.length);
    this.page=Math.min(this.page,pages-1);
    const item=items[this.page];
    if(item){
      panel(ctx,105,395,1838,250,'#e7eee2',26);
      panel(ctx,135,425,20,190,'#86ad83',7);
      label(ctx,clipped(item.title,26),185,490,83,'#1b3726','700');
      label(ctx,clipped(item.detail||'In Arbeit',35),185,570,62,'#52705a');
      label(ctx,this.page<currentProjects.length?'IN ARBEIT':'LOKAL',185,620,46,'#557b5c','700');
    }
    if(this.editing){
      panel(ctx,105,700,1838,135,'#d4e4d1',24);
      label(ctx,clipped(this.input.value||'Text eingeben und Enter drücken',30),145,787,70,'#203b28','600');
    }else{
      button(ctx,'+ NOTIZ',105,700,850,135,true,74);
      button(ctx,'LÖSCHEN',980,700,840,135,false,74);
      button(ctx,'VORHERIG',105,855,600,125,false,65);
      label(ctx,(this.page+1)+' / '+pages,860,938,66,'#52715a','700');
      button(ctx,'WEITER',1280,855,540,125,false,65);
    }
    label(ctx,'NOTIZEN BLEIBEN IN DIESEM BROWSER',110,1080,45,'#6b8270','700');
    this.hits=this.editing?[]:[
      {x:105,y:700,w:850,h:135,action:()=>this.beginEdit()},
      {x:980,y:700,w:840,h:135,action:()=>{if(this.local.length){this.local.pop();this.save();this.draw();}}},
      {x:105,y:855,w:600,h:125,action:()=>{this.page=Math.max(0,this.page-1);this.draw();}},
      {x:1280,y:855,w:540,h:125,action:()=>{this.page=Math.min(pages-1,this.page+1);this.draw();}}
    ];
    texture.needsUpdate=true;
  }
  click(uv:THREE.Vector2){const b=this.hits.find(h=>inside(uv.x*W,(1-uv.y)*H,h));b?.action();return !!b;}
}
