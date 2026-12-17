import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// The pitch keeps its local coordinates while the whole area moves with the narrower room.
export const FOOTBALL_OFFSET = -.8;
const GOAL_X = 6.05;
export const BALL_START = new THREE.Vector3(2.95, .231, 0);
export const BALL_RADIUS = .18;
export const GOAL_HALF_WIDTH = 1.55;
export const GOAL_HEIGHT = 2.05;

function turfTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#385b39'; ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(12,35,19,.18)' : 'rgba(162,191,120,.06)';
    ctx.fillRect(i * 128, 0, 128, 1024);
  }
  let seed = 32171;
  const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 26000; i++) {
    const x = random() * 1024, y = random() * 1024;
    ctx.strokeStyle = random() > .52 ? 'rgba(189,206,136,.16)' : 'rgba(6,24,12,.20)';
    ctx.lineWidth = .5 + random(); ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + random() * 2 - 1, y - 2 - random() * 4); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

function football() {
  const ball = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({color: 0xe9ece3, roughness: .63, metalness: .01});
  const shell = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS, 48, 32), leather);
  shell.castShadow = true; shell.receiveShadow = true; ball.add(shell);
  const ink = new THREE.MeshStandardMaterial({color: 0x1b2928, roughness: .67, side: THREE.DoubleSide});
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const positions = ico.getAttribute('position');
  const directions: THREE.Vector3[] = [];
  for (let i = 0; i < positions.count; i++) {
    const direction = new THREE.Vector3().fromBufferAttribute(positions, i).normalize();
    if (!directions.some(other => other.distanceTo(direction) < .001)) directions.push(direction);
  }
  ico.dispose();
  // Twelve panels follow the sphere instead of hovering above it.
  for (const normal of directions) {
    const tangent = new THREE.Vector3().crossVectors(normal, Math.abs(normal.y) > .9 ? new THREE.Vector3(1,0,0) : new THREE.Vector3(0,1,0)).normalize();
    const bitangent = new THREE.Vector3().crossVectors(normal, tangent).normalize();
    const vertices: number[] = [], indices: number[] = [];
    const rings = 8, segmentsPerSide = 5, columns = 5 * segmentsPerSide;
    // Subdivide the panels and project every vertex onto the sphere.
    // A single flat pentagon would cut through the curved surface.
    for (let ring = 0; ring <= rings; ring++) {
      const scale = ring / rings;
      for (let column = 0; column < columns; column++) {
        const side = Math.floor(column / segmentsPerSide), fraction = (column % segmentsPerSide) / segmentsPerSide;
        const a = Math.PI * 2 * side / 5, b = Math.PI * 2 * (side + 1) / 5;
        const u = (Math.cos(a) * (1-fraction) + Math.cos(b) * fraction) * .34 * scale;
        const v = (Math.sin(a) * (1-fraction) + Math.sin(b) * fraction) * .34 * scale;
        const point = normal.clone().addScaledVector(tangent,u).addScaledVector(bitangent,v).normalize().multiplyScalar(BALL_RADIUS + .002);
        vertices.push(...point.toArray());
      }
    }
    for (let ring = 0; ring < rings; ring++) for (let column = 0; column < columns; column++) {
      const next = (column + 1) % columns;
      const a = ring * columns + column, b = ring * columns + next;
      const c = (ring + 1) * columns + column, d = (ring + 1) * columns + next;
      indices.push(a,c,b,b,c,d);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    ball.add(new THREE.Mesh(geometry, ink));
  }
  return ball;
}

export class FootballArea {
  ball = football();
  keeper = new THREE.Group();
  marker = new THREE.Group();
  goalX = GOAL_X;
  net!:THREE.LineSegments;
  netBase!:Float32Array;
  netEnergy=0;
  netTime=0;
  goalLight!:THREE.PointLight;
  arms:{group:THREE.Group;side:number}[]=[];
  particles!:THREE.Points;
  velocities=new Float32Array(90*3);
  effectAge=0;
  effectDuration=0;
  constructor(scene: THREE.Object3D) {
    const frame = new THREE.MeshStandardMaterial({color: 0xe2e7da, roughness: .3, metalness: .55});
    const edge = new THREE.MeshStandardMaterial({color: 0x182b21, roughness: .88});
    const paint = new THREE.MeshStandardMaterial({color: 0xdde7d5, roughness: .92});
    const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
      const object = new THREE.Mesh(geometry, material); object.position.set(x,y,z);
      object.castShadow = true; object.receiveShadow = true; scene.add(object); return object;
    };
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material) =>
      mesh(new THREE.BoxGeometry(w,h,d), material, x,y,z);
    // The pitch sits inside a small stadium, with stands on both touchlines.
    const stand = new THREE.MeshStandardMaterial({color:0x263446,roughness:.82});
    const fascia = new THREE.MeshStandardMaterial({color:0x10182d,roughness:.65});
    const gold = new THREE.MeshStandardMaterial({color:0xffd23a,roughness:.58});
    const seatGeometry = new THREE.BoxGeometry(.17,.13,.15);
    const seatMaterial = new THREE.MeshStandardMaterial({roughness:.72});
    const seats = new THREE.InstancedMesh(seatGeometry,seatMaterial,90);
    const seatTransform = new THREE.Object3D();
    const seatColors = [new THREE.Color(0x253a68),new THREE.Color(0xffd23a),new THREE.Color(0xecead8)];
    let seatIndex=0;
    for (const side of [-1,1]) {
      // Each row rises away from the field; the open end faces the room.
      for (let row=0; row<3; row++) {
        const z=side*(2.22+row*.24), top=.18+row*.18;
        box(4.52,top/2,z,4.10,top,.25,stand);
        for (let column=0; column<15; column++) {
          seatTransform.position.set(2.65+column*.265,top+.07,z);
          seatTransform.rotation.set(0,0,0); seatTransform.updateMatrix();
          seats.setMatrixAt(seatIndex,seatTransform.matrix);
          seats.setColorAt(seatIndex,seatColors[(column+row*2+(side>0?1:0))%seatColors.length]);
          seatIndex++;
        }
      }
      // Low advertising boards frame the grass without hiding the goal.
      box(4.52,.19,side*2.08,4.10,.32,.06,fascia);
      box(4.52,.35,side*2.045,4.10,.035,.018,gold);
      // An overhanging roof and slim supports give the stands a stadium silhouette.
      box(4.52,1.12,side*2.50,4.25,.09,.92,fascia);
      box(4.52,1.06,side*2.045,4.25,.045,.055,gold);
      for (const x of [2.56,6.48]) {
        if (side>0 && x>6) continue; // Keep the adjacent photo gallery unobstructed.
        box(x,.56,side*2.78,.055,1.12,.055,frame);
      }
    }
    seats.instanceMatrix.needsUpdate=true; if(seats.instanceColor)seats.instanceColor.needsUpdate=true;
    seats.castShadow=true; seats.receiveShadow=true; scene.add(seats);

    // Floodlight towers make the football corner read as a stadium.
    const lampHousing = new THREE.MeshStandardMaterial({color:0x172137,roughness:.55});
    const lamp = new THREE.MeshBasicMaterial({color:0xffefb6});
    for (const x of [2.60,6.42]) for (const side of [-1,1]) {
      if (side>0 && x>6) continue;
      const z=side*2.78;
      box(x,1.28,z,.075,2.56,.075,frame);
      box(x,2.67,z,.58,.27,.14,lampHousing);
      for (let i=0;i<4;i++) box(x-.20+i*.135,2.67,z-side*.078,.09,.15,.025,lamp);
    }
    const arenaLight = new THREE.PointLight(0xffe8a9,9,7,2);
    arenaLight.position.set(4.5,2.8,0); scene.add(arenaLight);
    // Carpet and markings all touch the floor, facing the right-hand wall.
    box(4.58, .025, 0, 4.46, .05, 4.16, edge);
    const field = mesh(new THREE.PlaneGeometry(4.36, 4.06), new THREE.MeshStandardMaterial({map:turfTexture(), roughness:1}), 4.58, .051, 0);
    field.rotation.x = -Math.PI / 2; field.castShadow = false;
    for (const z of [-1.96,1.96]) box(4.58,.055,z,4.28,.005,.025,paint);
    for (const x of [2.44,6.72]) box(x,.055,0,.025,.005,3.94,paint);
    for (const z of [-1.67,1.67]) box(5.32,.056,z,1.42,.005,.022,paint);
    box(4.61,.056,0,.022,.005,3.34,paint);
    const spot = mesh(new THREE.CircleGeometry(.055,32),paint,BALL_START.x,.058,0);
    spot.rotation.x = -Math.PI/2; spot.castShadow = false;
    const ground = mesh(new THREE.RingGeometry(.19,.203,48),new THREE.MeshBasicMaterial({color:0xbecab6,transparent:true,opacity:.75,side:THREE.DoubleSide}),BALL_START.x,.06,0);
    ground.rotation.x=-Math.PI/2; ground.castShadow=false;
    const tube = (a: THREE.Vector3,b: THREE.Vector3,r=.045) => {
      const direction = b.clone().sub(a);
      const part = mesh(new THREE.CylinderGeometry(r,r,direction.length(),16),frame,...a.clone().add(b).multiplyScalar(.5).toArray() as [number,number,number]);
      part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
      return part;
    };
    // A complete goal frame with depth, braces and a net, set against the wall.
    for (const z of [-GOAL_HALF_WIDTH, GOAL_HALF_WIDTH]) {
      tube(new THREE.Vector3(GOAL_X,0,z),new THREE.Vector3(GOAL_X,GOAL_HEIGHT,z));
      tube(new THREE.Vector3(GOAL_X,GOAL_HEIGHT,z),new THREE.Vector3(6.76,GOAL_HEIGHT,z));
      tube(new THREE.Vector3(GOAL_X,0,z),new THREE.Vector3(6.76,0,z));
      tube(new THREE.Vector3(6.76,0,z),new THREE.Vector3(6.76,GOAL_HEIGHT,z),.025);
    }
    tube(new THREE.Vector3(GOAL_X,GOAL_HEIGHT,-GOAL_HALF_WIDTH),new THREE.Vector3(GOAL_X,GOAL_HEIGHT,GOAL_HALF_WIDTH));
    tube(new THREE.Vector3(6.76,GOAL_HEIGHT,-GOAL_HALF_WIDTH),new THREE.Vector3(6.76,GOAL_HEIGHT,GOAL_HALF_WIDTH),.025);
    const lines: number[] = [];
    const line = (a: number[], b: number[]) => lines.push(...a,...b);
    for (let z = -GOAL_HALF_WIDTH; z <= GOAL_HALF_WIDTH + .001; z += .155) {
      line([6.74,0,z],[6.74,GOAL_HEIGHT,z]); line([GOAL_X,GOAL_HEIGHT,z],[6.74,GOAL_HEIGHT,z]);
    }
    for (let y = .13; y < GOAL_HEIGHT; y += .13) {
      line([6.74,y,-GOAL_HALF_WIDTH],[6.74,y,GOAL_HALF_WIDTH]);
      for (const z of [-GOAL_HALF_WIDTH,GOAL_HALF_WIDTH]) line([GOAL_X,y,z],[6.74,y,z]);
    }
    for (let x = GOAL_X; x <= 6.74; x += .14)
      for (const z of [-GOAL_HALF_WIDTH,GOAL_HALF_WIDTH]) line([x,0,z],[x,GOAL_HEIGHT,z]);
    const netGeometry = new THREE.BufferGeometry();
    netGeometry.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
    this.net=new THREE.LineSegments(netGeometry,new THREE.LineBasicMaterial({color:0xc0d1bd,transparent:true,opacity:.65}));
    this.netBase=Float32Array.from((netGeometry.getAttribute('position') as THREE.BufferAttribute).array);
    scene.add(this.net);
    this.goalLight=new THREE.PointLight(0xb7f6a4,0,6,2);this.goalLight.position.set(5.75,1.7,0);scene.add(this.goalLight);
    const sparkCanvas=document.createElement('canvas');sparkCanvas.width=32;sparkCanvas.height=32;
    const spark=sparkCanvas.getContext('2d')!,gradient=spark.createRadialGradient(16,16,1,16,16,16);
    gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.35,'rgba(255,255,255,.9)');gradient.addColorStop(1,'rgba(255,255,255,0)');
    spark.fillStyle=gradient;spark.fillRect(0,0,32,32);
    const sparkGeometry=new THREE.BufferGeometry();
    sparkGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(90*3),3).setUsage(THREE.DynamicDrawUsage));
    sparkGeometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(90*3),3).setUsage(THREE.DynamicDrawUsage));
    this.particles=new THREE.Points(sparkGeometry,new THREE.PointsMaterial({map:new THREE.CanvasTexture(sparkCanvas),size:.12,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
    this.particles.visible=false;scene.add(this.particles);
    // A crouched keeper with connected limbs, gloves and a green kit.
    const shirt=new THREE.MeshStandardMaterial({color:0x176d41,roughness:.78});
    const shorts=new THREE.MeshStandardMaterial({color:0x202725,roughness:.88});
    const skin=new THREE.MeshStandardMaterial({color:0xb68a70,roughness:.76});
    const glove=new THREE.MeshStandardMaterial({color:0x202c2b,roughness:.58});
    const boot=new THREE.MeshStandardMaterial({color:0x141e1b,roughness:.58});
    const detail=new THREE.MeshStandardMaterial({color:0xa5baad,roughness:.72});
    const hair=new THREE.MeshStandardMaterial({color:0x29231e,roughness:.9});
    const part=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number)=>{
      const object=new THREE.Mesh(geometry,material);object.position.set(x,y,z);
      object.castShadow=true;object.receiveShadow=true;this.keeper.add(object);return object;
    };
    const rounded=(w:number,h:number,d:number,material:THREE.Material,x:number,y:number,z:number,r=.04)=>
      part(new RoundedBoxGeometry(w,h,d,3,r),material,x,y,z);
    const limb=(a:THREE.Vector3,b:THREE.Vector3,r:number,material:THREE.Material)=>{
      const delta=b.clone().sub(a);
      const shape=part(new THREE.CapsuleGeometry(r,Math.max(.01,delta.length()-2*r),5,20),material,...a.clone().add(b).multiplyScalar(.5).toArray() as [number,number,number]);
      shape.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return shape;
    };
    const torsoProfile=[new THREE.Vector2(.145,-.28),new THREE.Vector2(.19,-.23),new THREE.Vector2(.21,-.10),
      new THREE.Vector2(.235,.12),new THREE.Vector2(.22,.25),new THREE.Vector2(.15,.29),new THREE.Vector2(.08,.30)];
    const torso=part(new THREE.LatheGeometry(torsoProfile,40),shirt,-.035,1.17,0);
    torso.scale.x=.72;torso.rotation.z=.13;
    rounded(.28,.21,.40,shorts,0,.86,0,.07);
    part(new THREE.CylinderGeometry(.063,.075,.12,24),skin,-.07,1.51,0);
    const head=part(new THREE.SphereGeometry(.135,40,28),skin,-.075,1.67,0);head.scale.set(.86,1.15,.88);
    const scalp=part(new THREE.SphereGeometry(.137,36,22,0,Math.PI*2,0,Math.PI*.43),hair,-.07,1.68,0);scalp.scale.set(.88,1.12,.89);
    rounded(.009,.018,.14,detail,-.193,1.25,0,.003);
    for(const side of [-1,1]){
      const hip=new THREE.Vector3(0,.83,side*.13);
      const knee=new THREE.Vector3(-.09,.51,side*.32);
      const ankle=new THREE.Vector3(.015,.12,side*.40);
      const thighEnd=hip.clone().lerp(knee,.72);
      limb(hip,thighEnd,.10,shorts);
      limb(thighEnd,knee,.084,skin);
      part(new THREE.SphereGeometry(.08,20,16),skin,knee.x,knee.y,knee.z);
      limb(knee,ankle,.068,shirt);
      rounded(.28,.10,.15,boot,-.065,.05,side*.40,.045);
      rounded(.13,.012,.085,detail,-.12,.103,side*.40,.004);
      const shoulder=new THREE.Vector3(-.055,1.39,side*.20);
      const elbow=new THREE.Vector3(-.10,1.13,side*.34);
      const hand=new THREE.Vector3(-.17,.98,side*.47);
      const armStart=this.keeper.children.length;
      limb(shoulder,elbow,.075,shirt);limb(elbow,hand,.065,shirt);
      const mitt=part(new THREE.SphereGeometry(.085,24,18),glove,hand.x,hand.y,hand.z);mitt.scale.set(.8,1.1,.8);
      for(let finger=0;finger<4;finger++){
        const fingerZ=hand.z+side*(finger-1.5)*.028;
        const tip=part(new THREE.CapsuleGeometry(.018,.055,3,12),glove,hand.x-.012,hand.y-.073,fingerZ);
        tip.rotation.z=.15;
      }
      const armParts=this.keeper.children.slice(armStart);
      const arm=new THREE.Group();arm.position.copy(shoulder);this.keeper.add(arm);
      for(const piece of armParts){piece.position.sub(shoulder);arm.add(piece);}
      this.arms.push({group:arm,side});
      const ear=part(new THREE.SphereGeometry(.028,16,12),skin,-.07,1.67,side*.12);ear.scale.set(.7,1,.7);
      const eye=part(new THREE.SphereGeometry(.009,12,8),hair,-.191,1.69,side*.047);eye.scale.set(.6,1,1);
      const eyebrow=rounded(.006,.012,.043,hair,-.188,1.71,side*.047,.002);eyebrow.rotation.x=side*.1;
    }
    const nose=part(new THREE.SphereGeometry(.025,16,12),skin,-.194,1.655,0);nose.scale.set(.65,1.2,.8);
    this.keeper.position.set(5.93,.05,0); scene.add(this.keeper);
    this.ball.position.copy(BALL_START); scene.add(this.ball);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.075,.095,32), new THREE.MeshBasicMaterial({color:0xc7f1b8,side:THREE.DoubleSide,depthTest:false,transparent:true,opacity:.9}));
    ring.rotation.y = Math.PI/2; this.marker.add(ring);
    for (const z of [-.14,.14]) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(.005,.012,.06),new THREE.MeshBasicMaterial({color:0xc7f1b8,depthTest:false}));
      tick.position.z=z; this.marker.add(tick);
    }
    this.marker.position.set(5.88,1,0); this.marker.visible=false; scene.add(this.marker);
    const stadiumLight = new THREE.SpotLight(0xe6f2d8,35,11,Math.PI/5,.65,1.5);
    stadiumLight.position.set(3.6,4.6,0); stadiumLight.target.position.set(5.8,.6,0);
    scene.add(stadiumLight,stadiumLight.target);
  }
  reset() {
    this.ball.position.copy(BALL_START); this.ball.rotation.set(0,0,0);
    this.keeper.position.set(5.93,.05,0); this.keeper.rotation.x=0;
    for(const arm of this.arms)arm.group.rotation.x=0;
  }
  pose(dive:number) {
    for(const arm of this.arms)arm.group.rotation.x=-arm.side*dive*.8;
  }
  celebrate(result:'goal'|'saved'|'miss',impact:THREE.Vector3) {
    const goal=result==='goal';
    if(goal){this.netEnergy=1;this.netTime=0;}
    this.effectAge=0;this.effectDuration=goal?1.8:.65;
    this.goalLight.color.set(goal?0xacf5a5:result==='saved'?0xcce4ff:0xffd5a0);
    this.goalLight.position.copy(impact);
    const positions=this.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
    const colors=this.particles.geometry.getAttribute('color') as THREE.BufferAttribute;
    const palette=goal?[0xd8ffc5,0x94ec9c,0xffe7a2]:result==='saved'?[0xd6e9ff,0xffffff]:[0xffd1a0,0xfff0c9];
    const color=new THREE.Color();
    for(let i=0;i<positions.count;i++){
      const x=goal?GOAL_X-.05:impact.x,y=goal ? .5+Math.random()*1.3 : impact.y,z=goal?(Math.random()-.5)*2.5:impact.z;
      positions.setXYZ(i,x,y,z);color.set(palette[i%palette.length]);colors.setXYZ(i,color.r,color.g,color.b);
      this.velocities[i*3]=-(goal?1.1:0.6)-Math.random()*(goal?2.2:.7);
      this.velocities[i*3+1]=(goal ? .7 : .2)+Math.random()*(goal?2.2:1);
      this.velocities[i*3+2]=(Math.random()-.5)*(goal?3:1.2);
    }
    positions.needsUpdate=true;colors.needsUpdate=true;
    this.particles.visible=true;
  }
  update(dt:number) {
    if(this.netEnergy>0){
      this.netTime+=dt;this.netEnergy*=Math.exp(-3.3*dt);
      const net=this.net.geometry.getAttribute('position') as THREE.BufferAttribute;
      for(let i=0;i<net.count;i++){
        const x=this.netBase[i*3],y=this.netBase[i*3+1],z=this.netBase[i*3+2];
        const depth=Math.max(0,(x-GOAL_X)/.69);
        net.setX(i,x+Math.sin(this.netTime*26-y*3+z*4)*.09*this.netEnergy*depth);
      }
      net.needsUpdate=true;
      if(this.netEnergy<.01)this.netEnergy=0;
    }
    if(!this.particles.visible)return;
    this.effectAge+=dt;
    const life=Math.max(0,1-this.effectAge/this.effectDuration);
    const points=this.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
    for(let i=0;i<points.count;i++){
      this.velocities[i*3+1]-=4.2*dt;
      points.setXYZ(i,points.getX(i)+this.velocities[i*3]*dt,
        points.getY(i)+this.velocities[i*3+1]*dt,points.getZ(i)+this.velocities[i*3+2]*dt);
    }
    points.needsUpdate=true;
    (this.particles.material as THREE.PointsMaterial).opacity=life*.9;
    this.goalLight.intensity=life*(this.effectDuration>1?16:7);
    if(life<=0){this.particles.visible=false;this.goalLight.intensity=0;}
  }
  aim(horizontal:number, vertical:number) {
    this.marker.position.set(5.87,vertical,horizontal);
  }
}
