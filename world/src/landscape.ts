import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A real valley outside the window: ground, river, village, trees and the Alps, under a sky that
// reaches all the way round. Everything is placed relative to the outside of the window, looking south (+z).

const randomFrom = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const smooth = THREE.MathUtils.smoothstep,
  lerp = THREE.MathUtils.lerp;
function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function noise(x: number, y: number) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    fx = x - ix,
    fy = y - iy,
    u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), u), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v);
}
function fbm(x: number, y: number, octaves = 4) {
  let sum = 0,
    size = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x, y) * size;
    x = x * 2.03 + 7.1;
    y = y * 2.03 + 3.7;
    size *= 0.5;
  }
  return sum;
}

const riverZ = (x: number) => 92 + Math.sin(x / 46) * 15 + Math.sin(x / 19 + 1) * 4;
function groundHeight(x: number, z: number) {
  const distance = Math.hypot(x, z);
  let height = -2.9 - 13 * smooth(z + Math.abs(x) * 0.12, 0, 66);
  height += (fbm(x / 38 + 5, z / 38) - 0.47) * 5 * smooth(distance, 10, 60);
  height += smooth(distance, 165, 390) * (10 + 44 * fbm(x / 120 + 2, z / 120 + 9));
  const river = Math.abs(z - riverZ(x));
  return lerp(-18.6, height, smooth(river, 3, 17));
}
function forestShare(x: number, z: number) {
  const distance = Math.hypot(x, z),
    patch = fbm(x / 62 + 11, z / 62 + 4);
  return (
    smooth(patch + smooth(distance, 170, 300) * 0.2, 0.5, 0.56) *
    smooth(distance, 34, 62) *
    smooth(Math.abs(z - riverZ(x)), 8, 14) *
    (1 - villageShare(x, z))
  );
}
const villageShare = (x: number, z: number) => 1 - smooth(Math.hypot((x - 14) / 74, (z - 138) / 27), 0.8, 1.15);

const common = /* glsl */ `
  #ifndef OCTAVES
    #define OCTAVES 5
  #endif
  uniform vec3 uZenith,uMiddle,uHorizon,uLight,uAmbient,uLightDirection,uSunDirection,uGlow;
  uniform float uTime,uNight,uDay,uDusk;
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5,t=0.;for(int i=0;i<OCTAVES;i++){s+=a*noise(p);t+=a;p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s/t*.97;}
  float grain(vec3 p){return (noise(p.xy+p.z*.37)+noise(p.yz+p.x*.41+3.)+noise(p.zx+p.y*.33+7.))/3.;}
  vec3 skyColor(vec3 d){
    float h=max(d.y,0.);
    vec3 c=mix(uHorizon,uMiddle,smoothstep(0.,.26,h));c=mix(c,uZenith,smoothstep(.16,.85,h));
    float s=max(dot(d,uSunDirection),0.);
    return c+uGlow*(pow(s,5.)*.22+pow(s,40.)*.5)*(1.-smoothstep(.0,.7,h)*.5);
  }
  vec3 haze(vec3 color,vec3 toPoint,float amount){return mix(color,skyColor(normalize(vec3(toPoint.x,.015,toPoint.z))),amount);}
`;
const vertexShader = /* glsl */ `
  attribute float aPart;
  varying vec3 vWorld,vNormal,vLocal,vLocalNormal,vTint;varying float vPart,vSeed;
  void main(){
    vec4 p=vec4(position,1.);vec3 n=normal;vTint=vec3(1.);vSeed=0.;
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;n=mat3(instanceMatrix)*n;vSeed=fract(instanceMatrix[3].x*.371+instanceMatrix[3].z*.173);
    #endif
    #ifdef USE_INSTANCING_COLOR
      vTint=instanceColor;
    #endif
    p=modelMatrix*p;vWorld=p.xyz;vNormal=normalize(mat3(modelMatrix)*n);vLocal=position;vLocalNormal=normal;vPart=aPart;
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`;
const surfaceStart =
  common +
  /* glsl */ `
  uniform vec3 uOrigin;
  varying vec3 vWorld,vNormal,vLocal,vLocalNormal,vTint;varying float vPart,vSeed;
  float fog(float d,float strength){return (1.-exp(-d*strength))*mix(1.,.8,uNight);}
  void main(){
    vec3 toPoint=vWorld-cameraPosition,n=normalize(vNormal);float distanceTo=length(toPoint);vec2 p=vWorld.xz-uOrigin.xz;
`;
const surfaceEnd = /* glsl */ `
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const groundFragment =
  surfaceStart +
  /* glsl */ `
    float forest=vPart,near=1.-smoothstep(18.,70.,distanceTo);
    // Fields: large irregular parcels with their own green, mowing lines and hedges.
    vec2 q=mat2(.92,.39,-.39,.92)*p/vec2(44.,29.)+.16*vec2(noise(p/23.),noise(p/19.+4.));vec2 cell=floor(q),inside=fract(q);float id=hash(cell);
    vec3 field=mix(vec3(.105,.19,.045),vec3(.19,.26,.075),id);
    field=mix(field,vec3(.29,.25,.13),step(.8,id));field=mix(field,vec3(.15,.105,.065),step(.92,id));
    field*=.93+.07*sin(q.y*70.)*step(.45,id)*(1.-smoothstep(60.,170.,distanceTo));
    float edge=min(min(inside.x,1.-inside.x)*44.,min(inside.y,1.-inside.y)*29.);
    field=mix(field*.5,field,smoothstep(.5,1.6,edge+noise(p*.8)));
    vec3 meadow=mix(vec3(.055,.105,.026),vec3(.115,.155,.045),fbm(p/9.));
    field=mix(field,meadow,1.-smoothstep(30.,62.,length(p)));
    field*=.72+.56*fbm(p*.55);
    if(near>0.)field*=mix(1.,.45+1.1*noise(p*vec2(19.,11.))*(.6+.8*noise(p*47.)),near);
    // Woods seen from afar: rounded crowns with dark gaps.
    float crowns=noise(p*.34)*.6+noise(p*.83)*.4;
    vec3 wood=mix(vec3(.018,.04,.018),vec3(.075,.125,.045),crowns)*(.75+.5*noise(p/28.));
    vec3 base=mix(field,wood,smoothstep(.3,.62,forest+(crowns-.5)*.35));
    n=normalize(n+vec3(noise(p*.5)-.5,0.,noise(p*.5+9.)-.5)*mix(.25,1.1,forest));
    float light=max(dot(n,uLightDirection),0.);
    vec3 color=base*(uAmbient*(.65+.35*n.y)+uLight*light);
    // The river mirrors the sky; ripples break the reflection up.
    float across=abs(p.y-(92.+sin(p.x/46.)*15.+sin(p.x/19.+1.)*4.));float water=1.-smoothstep(5.,6.,across+noise(p*.35)*1.4);
    if(water>0.){
      vec3 view=normalize(toPoint);vec3 wave=normalize(vec3((noise(p*vec2(.9,2.3)+uTime*.5)-.5)*.16,1.,(noise(p*vec2(1.1,2.9)-uTime*.4)-.5)*.16));
      vec3 mirror=reflect(view,wave);mirror.y=abs(mirror.y);float fresnel=.12+.88*pow(1.-max(dot(-view,wave),0.),4.);
      color=mix(color,mix(vec3(.02,.055,.05)*(uAmbient+uLight*.3),skyColor(mirror),fresnel),water);
    }
    // Country road through the village with its lamps at night.
    float road=abs(p.y-(119.+sin(p.x/70.)*7.));color=mix(color,vec3(.24,.235,.22)*(uAmbient+uLight*max(uLightDirection.y,0.)),(1.-smoothstep(1.5,2.1,road))*(1.-forest));
    float lamp=length(vec2(mod(p.x,17.)-8.5,road*1.3));color+=vec3(1.,.55,.2)*exp(-lamp*lamp*.09)*(1.-smoothstep(85.,100.,abs(p.x-14.)))*(1.-uDay)*.32;
    color=haze(color,toPoint,fog(distanceTo,.00125));
` +
  surfaceEnd;
const mountainFragment =
  surfaceStart +
  /* glsl */ `
    float detail=fbm(p/9.),height=vWorld.y;
    n=normalize(n+vec3(noise(p/5.)-.5,0.,noise(p/5.+7.)-.5)*.9+vec3(noise(p/1.7)-.5,0.,noise(p/1.7+3.)-.5)*.45);
    float snow=smoothstep(17.,30.,height+(detail-.5)*22.)*smoothstep(.12,.42,n.y+(detail-.5)*.3);
    vec3 base=mix(mix(vec3(.05,.075,.05),vec3(.16,.165,.175),smoothstep(6.,24.,height+detail*10.)),vec3(.86,.9,.96),snow);
    vec3 color=base*(uAmbient*(.8+.2*n.y)+uLight*max(dot(n,uLightDirection),0.));
    color=haze(color,toPoint,mix(.56,.27,smoothstep(0.,42.,height)));
` +
  surfaceEnd;
const treeFragment =
  surfaceStart +
  /* glsl */ `
    vec3 leaf=vLocal*13.+vSeed*40.;float fine=1.-smoothstep(45.,130.,distanceTo);
    float clump=grain(leaf)*.5+mix(.25,grain(leaf*3.1)*.5,fine);clump=mix(clump,clump*(.5+grain(leaf*8.)),fine);clump=smoothstep(.18,.82,clump);
    n=normalize(n+(vec3(noise(leaf.xy*1.9),noise(leaf.yz*1.9+5.),noise(leaf.zx*1.9+9.))-.5)*1.4);
    float light=max(dot(n,uLightDirection)*.75+.25,0.),shade=mix(.35,1.,smoothstep(0.,.75,vLocal.y));
    vec3 color=vTint*(.3+1.35*clump)*shade*(uAmbient*(.7+.3*n.y)+uLight*light);
    color=haze(color,toPoint,fog(distanceTo,.00125));
` +
  surfaceEnd;
const houseFragment =
  surfaceStart +
  /* glsl */ `
    float light=max(dot(n,uLightDirection),0.);vec3 lit=uAmbient*(.75+.25*n.y)+uLight*light;
    vec3 roof=mix(vec3(.23,.085,.05),vec3(.13,.10,.085),step(.6,vSeed))*(.8+.4*noise(vLocal.xz*14.));
    vec3 color=(vPart>.5?roof:vTint*(.92+.08*noise(vLocal.xy*9.)))*lit;
    if(vPart<.5&&abs(vLocalNormal.y)<.4){
      // Two rows of windows; some are lit in the evening.
      vec2 grid=vec2((abs(vLocalNormal.x)>.5?vLocal.z:vLocal.x)*4.+.5,vLocal.y*2.);vec2 cell=floor(grid),f=abs(fract(grid)-.5);
      float pane=step(f.x,.2)*step(f.y,.24);float on=step(.52,hash(cell+floor(vSeed*97.)+vLocalNormal.xz*5.));
      vec3 glass=mix(vec3(.05,.06,.07),skyColor(vec3(0.,.3,-.95))*.3,.5);
      color=mix(color,mix(glass,vec3(1.25,.72,.3),on*(1.-uDay)*.95),pane);
    }
    color=haze(color,toPoint,fog(distanceTo,.0011));
` +
  surfaceEnd;
const skyVertex = /* glsl */ `varying vec3 vDirection;void main(){vec4 p=modelMatrix*vec4(position,1.);vDirection=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`;
const skyFragment =
  common +
  /* glsl */ `
  uniform vec3 uMoonDirection;varying vec3 vDirection;
  void main(){
    vec3 d=normalize(vDirection);vec3 color=skyColor(d);
    if(uNight>.02&&d.y>0.){
      // Stars sit on a grid of directions, thinner towards the hazy horizon.
      vec2 a=vec2(atan(d.x,d.z),asin(d.y))*vec2(62.,70.);vec2 cell=floor(a);float pick=hash(cell);
      vec2 at=vec2(hash(cell+3.),hash(cell+8.))*.7+.15;float size=mix(.05,.12,pow(hash(cell+13.),6.));
      float star=smoothstep(size,size*.25,length(fract(a)-at))*step(.6,pick);
      star*=(.3+.9*hash(cell+21.))*(.78+.22*sin(uTime*(1.+3.*pick)+pick*40.))*smoothstep(.02,.3,d.y);
      color+=vec3(.86,.93,1.)*star*uNight;
      float moon=dot(d,uMoonDirection),angle=acos(min(moon,1.));
      vec3 side=normalize(cross(uMoonDirection,vec3(0,1,0)));vec2 face=vec2(dot(d,side),dot(d,cross(side,uMoonDirection)))/.024;
      float disc=smoothstep(1.,.94,length(face));float seas=smoothstep(.42,.66,fbm(face*1.7+4.));
      color=mix(color,vec3(.98,.96,.86)*(1.05-.42*seas)*(1.-.22*dot(face,face)),disc*uNight);
      color+=vec3(.42,.52,.64)*(exp(-angle*13.)*.3+exp(-angle*48.)*.45)*uNight*(1.-disc);
    }
    float sun=acos(min(dot(d,uSunDirection),1.));
    color+=uGlow*smoothstep(.020,.015,sun)*5.*(1.-uNight);
    // Two scales of cloud on a flat layer overhead, drifting with the wind.
    if(d.y>.012){
      vec2 p=d.xz/(d.y+.09)*.85+vec2(uTime*.0045,uTime*.0012);
      float body=fbm(p*vec2(.8,1.15)+2.3),cover=smoothstep(.50,.76,body+.11*(noise(p*6.)-.5));
      vec2 towards=normalize(uLightDirection.xz+.0001)*.16;float shade=clamp(.5+(body-fbm((p+towards)*vec2(.8,1.15)+2.3))*3.4,0.,1.);
      vec3 dark=mix(uMiddle,uHorizon,.5)*mix(.78,.6,uDusk);vec3 bright=uAmbient*.35+uLight*.42+uGlow*.35*pow(max(dot(d,uSunDirection),0.),3.);
      vec3 cloud=mix(dark,max(bright,dark),shade);
      color=mix(color,cloud,cover*smoothstep(.012,.13,d.y)*mix(.86,.34,uNight));
    }
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Rings of vertices around the window: dense close by, wide far out.
function polarMesh(
  radii: number[],
  steps: number,
  height: (x: number, z: number, ring: number) => number,
  part: (x: number, z: number) => number,
) {
  const position: number[] = [],
    parts: number[] = [],
    index: number[] = [];
  radii.forEach((radius, ring) => {
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps - 0.5) * Math.PI,
        x = Math.sin(angle) * radius,
        z = Math.cos(angle) * radius;
      position.push(x, height(x, z, ring / (radii.length - 1)), z);
      parts.push(part(x, z));
      if (ring && i) {
        const a = ring * (steps + 1) + i,
          b = a - steps - 1;
        index.push(a, b, b - 1, a, b - 1, a - 1);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(parts, 1));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
const withPart = (geometry: THREE.BufferGeometry, part: number) => {
  const plain = geometry.index ? geometry.toNonIndexed() : geometry;
  plain.deleteAttribute('uv');
  plain.setAttribute(
    'aPart',
    new THREE.Float32BufferAttribute(new Array(plain.attributes.position.count).fill(part), 1),
  );
  return plain;
};
// Trees are one unit tall and stand on the origin.
function coniferGeometry() {
  const layers: THREE.BufferGeometry[] = [],
    random = randomFrom(77);
  for (let i = 0; i < 7; i++) {
    const cone = new THREE.ConeGeometry(0.21 * (1 - i / 8.2), 0.27, 11, 1, true),
      p = cone.attributes.position;
    for (let v = 0; v < p.count; v++)
      if (p.getY(v) < 0) {
        const spread = 0.72 + random() * 0.5;
        p.setXYZ(v, p.getX(v) * spread, p.getY(v) - random() * 0.035, p.getZ(v) * spread);
      }
    // Keep the seam closed after the jitter.
    p.setXYZ(p.count - 1, p.getX(12), p.getY(12), p.getZ(12));
    cone.computeVertexNormals();
    cone.translate(0, 0.2 + i * 0.112, 0);
    layers.push(withPart(cone, 0));
  }
  return mergeGeometries(layers)!;
}
function broadleafGeometry(balls: number, detail: number) {
  const crowns: THREE.BufferGeometry[] = [],
    random = randomFrom(913);
  for (let i = 0; i < balls; i++) {
    const angle = i * 2.4,
      out = i ? 0.13 + random() * 0.1 : 0,
      size = (balls > 6 ? 0.17 : 0.2) + random() * 0.08;
    const ball = new THREE.IcosahedronGeometry(size, detail),
      p = ball.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v),
        y = p.getY(v),
        z = p.getZ(v),
        bump = 0.8 + 0.45 * noise(x * 21 + i * 5 + y * 9, z * 21 + y * 17);
      p.setXYZ(v, x * bump, y * bump, z * bump);
    }
    ball.normalizeNormals();
    ball.translate(Math.cos(angle) * out, 0.42 + random() * 0.36, Math.sin(angle) * out);
    crowns.push(withPart(ball, 0));
  }
  const trunk = new THREE.CylinderGeometry(0.018, 0.028, 0.4, 6);
  trunk.translate(0, 0.18, 0);
  crowns.push(withPart(trunk, 0));
  return mergeGeometries(crowns)!;
}
// Unit house: walls one high, gable roof with overhang on top.
function houseGeometry() {
  const walls = new THREE.BoxGeometry(1, 1, 1);
  walls.translate(0, 0.5, 0);
  const roof = new THREE.BufferGeometry(),
    a = 0.56,
    z = 0.58,
    y = 0.97,
    top = 1.62;
  const quad = (p: number[][]) => [p[0], p[1], p[2], p[0], p[2], p[3]].flat();
  roof.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        ...quad([
          [a, y, z],
          [a, y, -z],
          [0, top, -z],
          [0, top, z],
        ]),
        ...quad([
          [-a, y, -z],
          [-a, y, z],
          [0, top, z],
          [0, top, -z],
        ]),
      ],
      3,
    ),
  );
  roof.computeVertexNormals();
  roof.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(12).fill(1), 1));
  const gable = new THREE.BufferGeometry();
  gable.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-0.5, 1, 0.5, 0.5, 1, 0.5, 0, 1.56, 0.5, 0.5, 1, -0.5, -0.5, 1, -0.5, 0, 1.56, -0.5],
      3,
    ),
  );
  gable.computeVertexNormals();
  gable.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(6).fill(0), 1));
  return mergeGeometries([withPart(walls, 0), roof, gable])!;
}

export function createLandscape(origin: THREE.Vector3) {
  const color = () => ({ value: new THREE.Color() }),
    direction = (x: number, y: number, z: number) => ({ value: new THREE.Vector3(x, y, z).normalize() });
  const uniforms = {
    uZenith: color(),
    uMiddle: color(),
    uHorizon: color(),
    uLight: color(),
    uAmbient: color(),
    uGlow: color(),
    uLightDirection: direction(0, 1, 0),
    uSunDirection: direction(0, 1, 0),
    uMoonDirection: direction(0.27, 0.34, 1),
    uOrigin: { value: origin },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uDay: { value: 1 },
    uDusk: { value: 0 },
  };
  const group = new THREE.Group();
  group.name = 'landscape';
  group.position.copy(origin);
  const material = (fragmentShader: string, side: THREE.Side = THREE.FrontSide) =>
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side });
  // Drawn after the room, so walls hide everything that the window does not show.
  const add = <T extends THREE.Mesh>(mesh: T, order: number) => {
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };

  const radii = Array.from({ length: 118 }, (_, i) => 0.15 * Math.pow(430 / 0.15, Math.pow(i / 117, 0.62)));
  add(new THREE.Mesh(polarMesh(radii, 190, groundHeight, forestShare), material(groundFragment, THREE.DoubleSide)), 7);
  const mountainRadii = Array.from({ length: 34 }, (_, i) => 400 + i * 6.6);
  add(
    new THREE.Mesh(
      polarMesh(
        mountainRadii,
        460,
        (x, z, ring) => {
          const ridge = 1 - Math.abs(2 * fbm(x / 74 + 3, z / 74 + 8, 5) - 1),
            rough = fbm(x / 21, z / 21, 4);
          return (
            -8 +
            Math.pow(ridge, 2.2) * (66 + 34 * noise(x / 130, 4)) * Math.sin(Math.min(1, ring * 1.25) * Math.PI * 0.62) +
            rough * 13
          );
        },
        () => 0,
      ),
      material(mountainFragment, THREE.DoubleSide),
    ),
    8,
  );
  add(
    new THREE.Mesh(
      new THREE.SphereGeometry(660, 40, 24),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    ),
    9,
  );

  const random = randomFrom(20813),
    matrix = new THREE.Matrix4(),
    turn = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    tint = new THREE.Color();
  type Spot = { x: number; z: number; size: number; wide: number };
  const plant = (geometry: THREE.BufferGeometry, spots: Spot[], paint: () => void) => {
    const trees = new THREE.InstancedMesh(geometry, material(treeFragment, THREE.DoubleSide), spots.length);
    spots.forEach(({ x, z, size, wide }, i) => {
      turn.setFromAxisAngle(up, random() * 6.28);
      trees.setMatrixAt(
        i,
        matrix.compose(
          new THREE.Vector3(x, groundHeight(x, z) - 0.25, z),
          turn,
          new THREE.Vector3(size * wide, size, size * wide),
        ),
      );
      paint();
      trees.setColorAt(i, tint);
    });
    trees.computeBoundingSphere();
    add(trees, 6);
  };
  const conifers: Spot[] = [],
    broadleaves: Spot[] = [];
  // Single trees frame the view close to the house, the rest fill the woods, river banks and gardens.
  for (const [x, z, size] of [
    [-19, 21, 11],
    [-24, 27, 13],
    [23, 30, 12],
    [31, 26, 14],
    [27, 38, 13],
  ])
    conifers.push({ x, z, size, wide: 1 });
  for (const [x, z, size] of [
    [15, 34, 9],
    [-13, 41, 9],
    [-33, 34, 11],
    [41, 41, 11],
    [4, 57, 8],
  ])
    broadleaves.push({ x, z, size, wide: 1.15 });
  for (let tries = 0; tries < 9000 && conifers.length + broadleaves.length < 980; tries++) {
    const angle = (random() - 0.5) * Math.PI * 0.97,
      distance = 45 + Math.pow(random(), 0.8) * 200,
      x = Math.sin(angle) * distance,
      z = Math.cos(angle) * distance;
    const bank = Math.abs(Math.abs(z - riverZ(x)) - 10) < 2,
      garden = villageShare(x, z) > 0.5;
    if (!(forestShare(x, z) > 0.55 || (bank && random() < 0.22) || (garden && random() < 0.1))) continue;
    if (Math.abs(z - 119 - Math.sin(x / 70) * 7) < 4) continue;
    const size = 6.5 + random() * 6;
    if (!bank && !garden && noise(x / 30, z / 30) > 0.42)
      conifers.push({ x, z, size: size * 1.15, wide: 0.85 + random() * 0.35 });
    else broadleaves.push({ x, z, size: garden ? size * 0.7 : size, wide: 0.9 + random() * 0.4 });
  }
  plant(coniferGeometry(), conifers, () =>
    tint.setRGB(0.045 + random() * 0.03, 0.1 + random() * 0.045, 0.05 + random() * 0.02),
  );
  const leafGreen = () => tint.setRGB(0.11 + random() * 0.07, 0.175 + random() * 0.06, 0.045 + random() * 0.025);
  // Only trees near the house need fine crowns.
  const isNear = ({ x, z }: Spot) => Math.hypot(x, z) < 72;
  plant(broadleafGeometry(11, 2), broadleaves.filter(isNear), leafGreen);
  plant(
    broadleafGeometry(5, 1),
    broadleaves.filter((spot) => !isNear(spot)),
    leafGreen,
  );

  const homes: { x: number; z: number; w: number; h: number; d: number; angle: number }[] = [];
  for (let tries = 0; tries < 900 && homes.length < 62; tries++) {
    const x = 14 + (random() - 0.5) * 150,
      z = 138 + (random() - 0.5) * 56,
      road = Math.abs(z - 119 - Math.sin(x / 70) * 7);
    if (
      villageShare(x, z) < 0.4 ||
      road < 7 ||
      Math.abs(z - riverZ(x)) < 16 ||
      Math.hypot(x - 8, z - 137) < 13 ||
      homes.some((home) => Math.hypot(home.x - x, home.z - z) < 11.5)
    )
      continue;
    homes.push({
      x,
      z,
      w: 6.5 + random() * 2.5,
      h: 4.6 + random() * 1.6,
      d: 8 + random() * 4,
      angle: (random() < 0.5 ? 0 : Math.PI / 2) + (random() - 0.5) * 0.5,
    });
  }
  homes.push(
    { x: 8, z: 140, w: 8, h: 6.5, d: 17, angle: 1.35 },
    { x: -46, z: 66, w: 9, h: 5, d: 15, angle: 0.5 },
    { x: 58, z: 60, w: 8, h: 5, d: 12, angle: 1.9 },
  );
  const houses = new THREE.InstancedMesh(houseGeometry(), material(houseFragment, THREE.DoubleSide), homes.length);
  homes.forEach(({ x, z, w, h, d, angle }, i) => {
    houses.setMatrixAt(
      i,
      matrix.compose(
        new THREE.Vector3(x, groundHeight(x, z) - 0.4, z),
        turn.setFromAxisAngle(up, angle),
        new THREE.Vector3(w, h, d),
      ),
    );
    const warm = random();
    houses.setColorAt(i, tint.setRGB(0.62 + warm * 0.16, 0.58 + warm * 0.12, 0.48 + warm * 0.08));
  });
  houses.computeBoundingSphere();
  add(houses, 6);
  // The church tower with its pointed roof is the landmark of the village.
  const tower = new THREE.BoxGeometry(3.6, 15, 3.6);
  tower.translate(0, 7.5, 0);
  const spire = new THREE.ConeGeometry(3, 10, 4);
  spire.rotateY(Math.PI / 4);
  spire.translate(0, 20, 0);
  const church = add(
    new THREE.Mesh(
      mergeGeometries([withPart(tower, 1), withPart(spire, 1)])!,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader:
          surfaceStart +
          `vec3 color=(vLocal.y>15.?vec3(.16,.075,.055):vec3(.66,.63,.56))*(uAmbient+uLight*max(dot(n,uLightDirection),0.))+(vLocal.y<15.?vec3(.32,.18,.07)*(1.-uDay)*(1.-vLocal.y/19.):vec3(0.));color=haze(color,toPoint,fog(distanceTo,.0011));` +
          surfaceEnd,
      }),
    ),
    6,
  );
  church.position.set(-2, groundHeight(-2, 138) - 0.4, 138);
  church.rotation.y = 0.22;
  // Weaker devices calculate less detail in clouds and ground.
  const setDetail = (high: boolean) =>
    group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const shader = object.material as THREE.ShaderMaterial;
      shader.defines = high ? {} : { OCTAVES: 3 };
      shader.needsUpdate = true;
    });
  return { group, uniforms, setDetail };
}
