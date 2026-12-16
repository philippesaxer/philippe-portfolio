import { fitCanvasText, wrapCanvasText } from '../canvas-text.js';
import { translateDocument, t } from '../i18n.js';
translateDocument();
import * as THREE from 'three';
import { activeProjects } from '../world/src/projects';
import { markerStorageKey, readMarkerInk, saveMarkerInk, drawMarkerInk, type MarkerPoint, type MarkerStroke } from '../world/src/marker-ink';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const sections = [...document.querySelectorAll<HTMLElement>('.stage')];
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.scene-nav a')];
const canvas = $<HTMLCanvasElement>('#board-scene');
const boardTools = $('#board-tools');
const markerToggle = $<HTMLButtonElement>('#marker-toggle');
const markerUndo = $<HTMLButtonElement>('#marker-undo');
const markerClear = $<HTMLButtonElement>('#marker-clear');
const markerStatus = $('#marker-status');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let refreshBoard = () => {};
let strokes: MarkerStroke[] = [];
try { strokes = readMarkerInk(); } catch { markerStatus.textContent = t('Die gespeicherte Zeichnung konnte nicht geladen werden.'); }
function updateMarkerTools() {
  markerUndo.disabled = strokes.length === 0;
  markerClear.disabled = strokes.length === 0;
}
function persistInk() {
  try { saveMarkerInk(strokes); markerStatus.textContent = ''; }
  catch { markerStatus.textContent = t('Speichern nicht möglich. Die Zeichnung bleibt nur während dieses Besuchs sichtbar.'); }
  updateMarkerTools(); refreshBoard();
}
updateMarkerTools();

addEventListener('storage', event => {
  if (event.key === markerStorageKey) {
    try { strokes = readMarkerInk(); updateMarkerTools(); refreshBoard(); }
    catch { markerStatus.textContent = t('Die Zeichnung konnte nicht geladen werden.'); }
  }
});
addEventListener('pageshow', () => {
  try { strokes = readMarkerInk(); updateMarkerTools(); refreshBoard(); }
  catch { markerStatus.textContent = t('Die Zeichnung konnte nicht geladen werden.'); }
});
try {
  let invalidate = () => {};
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101c15);
  scene.fog = new THREE.Fog(0x101c15, 25, 48);
  const camera = new THREE.PerspectiveCamera(43, 1, .1, 80);
  scene.add(new THREE.HemisphereLight(0xe6f2dc, 0x263a2d, 2));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.2);
  sun.position.set(-5, 12, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 12, bottom: -4, near: .1, far: 35 });
  sun.shadow.normalBias = .03; scene.add(sun);
  const glow = new THREE.PointLight(0xb7d9a6, 38, 20, 2); glow.position.set(1, 8, 5); scene.add(glow);

  const mat = (color: THREE.ColorRepresentation, roughness = .85, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  function box(parent: THREE.Object3D, size: [number, number, number], color: THREE.ColorRepresentation, pos: [number, number, number], roughness = .85) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat(color, roughness));
    mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function sphere(parent: THREE.Object3D, radius: number, color: THREE.ColorRepresentation, pos: [number, number, number]) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), mat(color, .45, .15));
    mesh.position.set(...pos); mesh.castShadow = true; parent.add(mesh); return mesh;
  }
  function texture(draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void, width = 1200, height = 900) {
    const c = document.createElement('canvas'); c.width = width; c.height = height;
    draw(c.getContext('2d')!, width, height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function plane(parent: THREE.Object3D, map: THREE.Texture, width: number, height: number, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide }));
    mesh.position.set(x, y, z); mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) {
    return wrapCanvasText(ctx,text,x,y,maxWidth,lineHeight,maxLines);
  }
  function curve(points: THREE.Vector3[], color: number, radius = .018) {
    const path = new THREE.CatmullRomCurve3(points);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, 80, radius, 8, false),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .25, roughness: .55 }));
    scene.add(mesh);
  }

  // A single large wall, with layers and objects standing out from the surface.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), mat(0x1a2b20));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.12; floor.receiveShadow = true; scene.add(floor);
  box(scene, [23.5, 9.3, .45], 0x718174, [0, 4.8, -.45]);
  box(scene, [23, 8.8, .1], 0xe3e8e2, [0, 4.8, -.17]);
  const wallTex = texture((c,w,h) => {
    c.fillStyle = '#f6f6f1'; c.fillRect(0,0,w,h);
    c.strokeStyle = '#a7b8a7'; c.globalAlpha = .13; c.lineWidth = 1;
    for (let x=0;x<w;x+=28) { c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke(); }
    for (let y=0;y<h;y+=28) { c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke(); }
    c.globalAlpha=1;
    // Hand-drawn marker details are part of the wall, behind the objects.
    c.lineWidth=5;c.lineCap='round';c.strokeStyle='#b8d1b5';
    c.beginPath();c.arc(95,125,44,0,Math.PI*1.8);c.stroke();
    c.beginPath();c.moveTo(157,84);c.lineTo(205,64);c.lineTo(230,104);c.stroke();
    c.strokeStyle='#edb6a5';
    for(let i=0;i<3;i++){c.beginPath();c.arc(1890+i*38,130,11,0,Math.PI*2);c.stroke();}
    c.strokeStyle='#b7c8a5';c.setLineDash([12,12]);c.beginPath();c.moveTo(115,670);c.bezierCurveTo(400,600,650,710,880,670);c.stroke();c.setLineDash([]);
    c.fillStyle='#8e9f8d';c.font='700 20px system-ui';c.fillText('IDEAS  /  CONNECT  /  CREATE',80,730);
  }, 2048, 768);
  plane(scene, wallTex, 22.8, 8.6, 0, 4.8, -.1);
  box(scene, [23.4,.18,.3], 0xc2cdc3, [0,9.39,-.1]);
  box(scene, [23.4,.18,.5], 0xc2cdc3, [0,.22,.02]);
  box(scene, [.18,9.2,.3], 0xc2cdc3, [-11.65,4.8,-.1]);
  box(scene, [.18,9.2,.3], 0xc2cdc3, [11.65,4.8,-.1]);

  // Physical markers and an eraser sit on the board's aluminium tray.
  const markerColors=[0x719a72,0xe17c90,0xf2b758,0x9eb58b];
  markerColors.forEach((color,i)=>{
    const marker=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,1.02,16),mat(0xf6f7f4,.35));
    marker.rotation.z=Math.PI/2;marker.position.set(-9.4+i*1.3,.36,.23);marker.castShadow=true;scene.add(marker);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.25,16),mat(color,.38));
    cap.rotation.z=Math.PI/2;cap.position.set(-9.85+i*1.3,.36,.23);scene.add(cap);
  });
  const eraser=box(scene,[.85,.16,.32],0x879a89,[8.8,.36,.18]);
  eraser.rotation.z=.04;
  const titleTex = texture((c,w,h) => {
    c.fillStyle='#f9f9f4';c.fillRect(0,0,w,h);
    c.fillStyle='#6b876c';c.font='700 32px system-ui';c.fillText('PHILIPPE SAXER  /  WORK IN PROGRESS',65,70);
    c.fillStyle='#20372b';c.font='700 105px system-ui';fitCanvasText(c,t('Ideen, die weitergehen.'),65,195,1050);
    c.fillStyle='#6b816b';c.font='500 32px system-ui';fitCanvasText(c,t('EIN BOARD VOLLER PROJEKTE, GEDANKEN UND NEUER WEGE'),68,265,1060);
  }, 1200, 320);
  box(scene,[9.2,2.5,.08],0xf2f3ef,[0,7.45,.12]);
  plane(scene,titleTex,9.15,2.45,0,7.45,.17);
  sphere(scene,.09,0x5e765f,[-4.35,8.53,.26]); sphere(scene,.09,0x5e765f,[4.35,8.53,.26]);

  const positions = [-8, -3, 2, 7];
  const projectColors = ['#fff0bc','#dcebd5','#f9dce5','#e6ebd9'];
  const projectUrls = ['/world/','/#projekte','/#projekte'];
  const clickables: THREE.Object3D[] = [];
  let noteMap: THREE.CanvasTexture | null = null;
  const decorations: THREE.Group[] = [];

  function drawCard(index: number) {
    return (c: CanvasRenderingContext2D,w: number,h: number) => {
      c.fillStyle=projectColors[index];c.fillRect(0,0,w,h);
      c.strokeStyle='rgba(49,66,95,.18)';c.lineWidth=3;c.strokeRect(32,32,w-64,h-64);
      const item = activeProjects[index];
      c.fillStyle=['#a56b21','#5d855e','#b05c78','#788e65'][index];c.font='700 30px system-ui';
      fitCanvasText(c,index===3?t('DEIN PLATZ AUF DEM BOARD'):String(index+1).padStart(2,'0')+'  /  '+(item.tag||t('PROJEKT')),72,100,1055);
      c.fillStyle='#20372b';c.font='700 92px system-ui';
      const title = index===3 ? t('Deine Ideen.') : item.title;
      let y=wrap(c,title,72,240,900,94,2);
      c.fillStyle='#435a48';c.font='500 46px system-ui';
      if(index!==3) wrap(c,item.detail,72,Math.max(385,y+95),800,52,5);
      c.fillStyle='#687e68';c.font='700 30px system-ui';
      fitCanvasText(c,t(index===3?'MARKER WÄHLEN  /  HIER SCHREIBEN':'KLICKEN  /  MEHR ENTDECKEN'),72,805,1055);
    };
  }
  positions.forEach((x,index) => {
    const group = new THREE.Group(); group.position.set(x,3.35,.02);
    group.rotation.z = index % 2 ? -.025 : .025; scene.add(group);
    box(group,[4.2,3.2,.09],projectColors[index],[0,0,.2]);
    const map=texture(drawCard(index)); if(index===3) noteMap=map;
    const paper=plane(group,map,4.16,3.16,0,0,.255);
    paper.userData.action=index===3?'notes':'link'; paper.userData.url=projectUrls[index];clickables.push(paper);
    const pin=sphere(group,.095,0x506b54,[0,1.42,.35]);pin.scale.z=.7;
    const tape=box(group,[.72,.19,.025],0xfaf4e6,[1.5,1.48,.32]);tape.rotation.z=-.17;
    const prop = new THREE.Group(); prop.position.set(1.30,-.88,.8); group.add(prop); prop.scale.setScalar(1.65); decorations.push(prop);
    if(index===0){
      // A tiny room: the idea of a world becomes an object on the board.
      box(prop,[.78,.08,.58],0x648766,[0,-.13,0]);
      box(prop,[.08,.55,.58],0xd5e2cf,[-.35,.18,0]);
      box(prop,[.72,.55,.08],0xb8cbb2,[0,.18,-.25]);
      box(prop,[.29,.14,.23],0xe49d62,[.04,-.02,-.08]);
      box(prop,[.18,.28,.08],0xffe6a7,[-.13,.24,-.19]);
      box(prop,[.32,.08,.13],0xf0bb87,[.03,.12,-.13]);
      box(prop,[.08,.22,.08],0x3d5d48,[.08,.26,-.17]);
      sphere(prop,.075,0xf4f5f1,[.23,-.02,.14]);
      const lamp=new THREE.Mesh(new THREE.ConeGeometry(.10,.14,16),mat(0xffd07a));
      lamp.position.set(-.22,.42,.06);prop.add(lamp);
    }else if(index===1){
      for(let j=0;j<3;j++){const ticket=box(prop,[.65,.38,.06],j===0?0xf4f8f1:0x9fc49b,[(j-1)*.09,(1-j)*.1,j*.08]);ticket.rotation.z=(j-1)*.13;}
      sphere(prop,.07,0x648e68,[.17,.14,.3]);
      const bubble=box(prop,[.31,.25,.08],0x638d67,[.36,.29,.38]);bubble.rotation.z=.12;
      const bubbleText=texture((c,w,h)=>{c.fillStyle='#638d67';c.fillRect(0,0,w,h);c.fillStyle='#ffffff';c.font='700 170px system-ui';c.fillText('?',70,175);},256,256);
      plane(prop,bubbleText,.26,.22,.36,.29,.43);
    }else if(index===2){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.31,.045,12,36),mat(0xb76683,.5,.3));ring.position.z=.1;prop.add(ring);
      box(prop,[.035,.21,.035],0xb76683,[0,.08,.13]);const hand=box(prop,[.17,.035,.035],0xb76683,[.08,0,.13]);hand.rotation.z=.4;
      sphere(prop,.045,0xffd08b,[0,0,.16]);
      const heart=new THREE.Shape();heart.moveTo(0,-.18);
      heart.bezierCurveTo(-.43,.06,-.30,.32,0,.13);heart.bezierCurveTo(.30,.32,.43,.06,0,-.18);
      const heartMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(heart,{depth:.07,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2}),mat(0xe583a3,.5));
      heartMesh.scale.setScalar(.7);heartMesh.position.set(.36,-.18,.3);prop.add(heartMesh);
    }else{
      const pencil=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.9,6),mat(0x94af81));pencil.rotation.z=-.8;prop.add(pencil);
      const tip=new THREE.Mesh(new THREE.ConeGeometry(.07,.16,6),mat(0x506650));tip.position.set(-.37,-.37,0);tip.rotation.z=2.35;prop.add(tip);
      const cap=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.12,6),mat(0xf5c2d5));cap.position.set(.34,.34,0);cap.rotation.z=-.8;prop.add(cap);
      sphere(prop,.065,0xffd47e,[-.38,.26,.2]);sphere(prop,.04,0x90b78a,[.35,-.23,.22]);
    }
  });
  refreshBoard = () => {
    if (!noteMap) return;
    const c = noteMap.image as HTMLCanvasElement;
    const ctx = c.getContext('2d')!; drawCard(3)(ctx,c.width,c.height); drawMarkerInk(ctx,c.width,c.height,strokes); noteMap.needsUpdate=true; invalidate();
  };
  refreshBoard();

  // Threads turn the separate ideas into one map.
  for(let i=0;i<positions.length-1;i++){
    const a=positions[i], b=positions[i+1];
    curve([new THREE.Vector3(a,4.82,.38),new THREE.Vector3(a+1.5,5.55,.55),new THREE.Vector3(b-1.4,5.65,.5),new THREE.Vector3(b,4.82,.38)],[0xf69b74,0x89b589,0xe69bb6][i],.03);
    sphere(scene,.06,0x8ba18a,[(a+b)/2,5.64,.53]);
  }
  curve([new THREE.Vector3(-10,6,.15),new THREE.Vector3(-7,6.5,.24),new THREE.Vector3(-4,5.95,.3)],0xa7c5a1,.015);
  curve([new THREE.Vector3(4,6,.15),new THREE.Vector3(7,6.48,.25),new THREE.Vector3(10,6,.15)],0xa7c5a1,.015);
  for(let i=0;i<18;i++){
    const x=-10.4+(i%9)*2.6, y=i<9?9.04:.55;
    sphere(scene,.035,0xa8baa8,[x,y,.06]);
  }

  const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
  let press: {x:number;y:number}|null=null;
  let markerMode=false, drawingId:number|null=null, currentStroke:MarkerStroke|null=null;
  function setMarkerMode(enabled:boolean) {
    markerMode=enabled; markerToggle.setAttribute('aria-pressed',String(enabled));
    markerToggle.textContent=t(enabled?'✓ Marker aktiv · Fertig':'✎ Marker verwenden');
    canvas.classList.toggle('marker-active',enabled);
    decorations[3].visible=!enabled;
    if(!enabled && drawingId!==null)finishDrawing();
    invalidate();
  }
  markerToggle.addEventListener('click',()=>setMarkerMode(!markerMode));
  markerUndo.addEventListener('click',()=>{if(strokes.length){strokes.pop();persistInk();}});
  markerClear.addEventListener('click',()=>{if(strokes.length){strokes=[];persistInk();}});
  function hitAt(event:PointerEvent, objects:THREE.Object3D[]) {
    const rect=canvas.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height*2-1));
    camera.updateMatrixWorld();raycaster.setFromCamera(pointer,camera);
    return raycaster.intersectObjects(objects,false)[0];
  }
  function addMarkerPoint(event:PointerEvent) {
    const uv=hitAt(event,[clickables[3]])?.uv;
    if(!uv){currentStroke=null;return;}
    const point:MarkerPoint=[Math.max(0,Math.min(1,uv.x)),Math.max(0,Math.min(1,1-uv.y))];
    if(!currentStroke || currentStroke.length>=1500){
      if(strokes.length>=500){markerStatus.textContent=t('Die Zeichenfläche ist voll. Entferne einen Strich, um weiterzuzeichnen.');return;}
      currentStroke=[point];strokes.push(currentStroke);
    }else {
      const previous=currentStroke[currentStroke.length-1];
      if(Math.hypot(point[0]-previous[0],point[1]-previous[1])<.001)return;
      currentStroke.push(point);
    }
    updateMarkerTools();refreshBoard();
  }
  function finishDrawing() {
    if(drawingId===null)return;
    drawingId=null;currentStroke=null;persistInk();
  }
  canvas.addEventListener('pointerdown',event=>{
    if(markerMode){
      if(event.button!==0 || drawingId!==null || !hitAt(event,[clickables[3]]))return;
      event.preventDefault();drawingId=event.pointerId;canvas.setPointerCapture(event.pointerId);addMarkerPoint(event);return;
    }
    press={x:event.clientX,y:event.clientY};
  });
  canvas.addEventListener('pointermove',event=>{
    if(drawingId!==event.pointerId)return;
    event.preventDefault();
    const points=event.getCoalescedEvents?.() || [event];
    if(points.length)points.forEach(addMarkerPoint);else addMarkerPoint(event);
  });
  canvas.addEventListener('pointerup',event=>{
    if(drawingId===event.pointerId){addMarkerPoint(event);finishDrawing();return;}
    if(markerMode || !press || Math.hypot(event.clientX-press.x,event.clientY-press.y)>8){press=null;return;}
    press=null;
    const hit=hitAt(event,clickables)?.object;
    if(hit?.userData.action==='notes'){
      if(boardTools.hidden)navLinks[4].click();
      else setMarkerMode(true);
    }
    else if(hit?.userData.url)location.href=hit.userData.url;
  });
  canvas.addEventListener('pointercancel',event=>{if(drawingId===event.pointerId)finishDrawing();press=null;});
  canvas.addEventListener('lostpointercapture',event=>{if(drawingId===event.pointerId)finishDrawing();});

  const scrollbar=$<HTMLElement>('#scene-scrollbar');
  const scrollRange=()=>Math.max(0,document.documentElement.scrollHeight-innerHeight);
  function updateScrollbar(){
    const range=scrollRange(),value=range?THREE.MathUtils.clamp(scrollY/range,0,1):0;
    scrollbar.style.setProperty('--scene-progress',(value*100)+'%');
    scrollbar.setAttribute('aria-valuenow',String(Math.round(value*100)));
  }
  function scrollFromPointer(event:PointerEvent){
    const rect=scrollbar.getBoundingClientRect(),value=THREE.MathUtils.clamp((event.clientY-rect.top-8)/Math.max(1,rect.height-16),0,1);
    window.scrollTo({top:value*scrollRange(),behavior:'instant'});
  }
  scrollbar.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();scrollbar.focus({preventScroll:true});scrollbar.setPointerCapture(event.pointerId);scrollFromPointer(event);});
  scrollbar.addEventListener('pointermove',event=>{if(scrollbar.hasPointerCapture(event.pointerId))scrollFromPointer(event);});
  scrollbar.addEventListener('keydown',event=>{
    const offsets:Record<string,number>={ArrowUp:-innerHeight/10,ArrowDown:innerHeight/10,PageUp:-innerHeight,PageDown:innerHeight};
    if(event.key==='Home')window.scrollTo({top:0,behavior:'instant'});
    else if(event.key==='End')window.scrollTo({top:scrollRange(),behavior:'instant'});
    else if(event.key in offsets)window.scrollTo({top:scrollY+offsets[event.key],behavior:'instant'});
    else return;event.preventDefault();
  });
  let target=0, position=0, raf=0, last=performance.now();
  invalidate=()=>{if(!raf)raf=requestAnimationFrame(render);};
  function measure() {
    const scroll=window.scrollY;
    let i=sections.length-1;while(i>0 && scroll<sections[i].offsetTop)i--;
    const next=sections[i+1];
    target=i+(next?Math.max(0,Math.min(1,(scroll-sections[i].offsetTop)/(next.offsetTop-sections[i].offsetTop))):0);
    const active=Math.min(sections.length-1,Math.round(target));
    navLinks.forEach((link,n)=>n===active?link.setAttribute('aria-current','true'):link.removeAttribute('aria-current'));
    boardTools.hidden=active!==4;
    if(active!==4 && markerMode)setMarkerMode(false);
    updateScrollbar();
    if(!raf)raf=requestAnimationFrame(render);
  }
  function frame(index:number,mobile:boolean){
    if(index===0)return {p:new THREE.Vector3(0,6.1,mobile?27.5:16),l:new THREE.Vector3(0,mobile?4.7:5,0)};
    const x=positions[index-1];
    return {p:new THREE.Vector3(x+(mobile ? .3 : 1.55),3.8,mobile?13.5:6.6),l:new THREE.Vector3(x,3.3,.1)};
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();measure();
  }
  function render(now:number) {
    raf=0;
    const dt=Math.min((now-last)/1000,.1);last=now;
    position=reduced.matches?target:position+(target-position)*(1-Math.exp(-dt*8));
    if(Math.abs(position-target)<.001)position=target;
    const mobile=innerWidth<=700, a=Math.floor(position), b=Math.min(a+1,4), t=position-a;
    const from=frame(a,mobile),to=frame(b,mobile);
    camera.position.copy(from.p).lerp(to.p,t);
    const arc=Math.sin(Math.PI*t);
    camera.position.z-=arc*(mobile ? .5 : 1.2);camera.position.y+=arc*.55;
    camera.position.x+=arc*(a%2===0 ? .45 : -.45);
    camera.lookAt(from.l.lerp(to.l,t));
    if(!reduced.matches)decorations.forEach((prop,i)=>{prop.rotation.y=Math.sin(now*.0012+i)*.12;prop.position.y=-.88+Math.sin(now*.0014+i)*.035;});
    renderer.render(scene,camera);
    if(position!==target || (!reduced.matches && !document.hidden))raf=requestAnimationFrame(render);
  }
  addEventListener('scroll',measure,{passive:true});addEventListener('resize',resize);
  reduced.addEventListener('change',measure);document.addEventListener('visibilitychange',()=>{if(!document.hidden)measure();});resize();
} catch (error) {
  console.warn('3D-Ansicht konnte nicht gestartet werden.',error);
  document.documentElement.classList.add('no-webgl');canvas.hidden=true;boardTools.hidden=true;
}
