import * as THREE from 'three';
import { addBox, canvasTexture, createCanvas, fitModel } from '../../three-helpers';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { gamePoster, hobbyPoster } from './football-posters';
import { addCylinder, builtInBall, builtInBoots, builtInJersey } from './football-shapes';

const openAngle = 0.58,
  ajarAngle = 2.45;
// The two doors cover the cabinet width with a small seam when closed.
const cabinetWidth = 1.64,
  doorSeam = 0.004,
  doorWidth = (cabinetWidth - doorSeam) / 2,
  doorHeight = 2.42;

type LockerMaterials = Record<'painted' | 'interior' | 'edge' | 'steel' | 'tape', THREE.Material>;

// The open locker sits against the right wall, beside the FC Brugg photographs.
export class FootballArea {
  onBallModel?: (model: THREE.Object3D) => void;
  private doors: THREE.Group[];
  private doorOpen = 0;
  private doorTarget = 0;

  constructor(scene: THREE.Object3D, renderer: THREE.WebGLRenderer) {
    const locker = new THREE.Group();
    locker.position.set(5.99, 0, 0);
    locker.rotation.y = -Math.PI / 2;
    locker.scale.setScalar(1.18);
    scene.add(locker);
    const materials = lockerMaterials();
    addCabinet(locker, materials);
    this.doors = [addDoor(locker, materials, -1, gamePoster()), addDoor(locker, materials, 1, hobbyPoster())];
    this.updateDoors(0, 0, 0, true);
    this.addContents(locker, materials.steel, renderer);
    const softLight = new THREE.PointLight(0xffe3b6, 4, 4, 2);
    softLight.position.set(0, 2.4, 1.15);
    locker.add(softLight);
  }

  // The doors stand ajar and swing open for whoever comes close.
  updateDoors(dt: number, x: number, z: number, animate: boolean) {
    const distance = Math.hypot(x - 5.2, z);
    if (distance < 3.4) this.doorTarget = 1;
    else if (distance > 4.2) this.doorTarget = 0;
    this.doorOpen = animate ? THREE.MathUtils.damp(this.doorOpen, this.doorTarget, 3.6, dt) : 1;
    const angle = THREE.MathUtils.lerp(ajarAngle, openAngle, this.doorOpen);
    this.doors[0].rotation.y = angle;
    this.doors[1].rotation.y = -angle;
  }

  // Local CC0 models provide detailed cloth, leather and stitched panels.
  private addContents(locker: THREE.Group, steel: THREE.Material, renderer: THREE.WebGLRenderer) {
    const jersey = builtInJersey(steel),
      boots = builtInBoots(),
      ball = builtInBall();
    locker.add(jersey, boots, ball);
    const ktx2 = new KTX2Loader().setTranscoderPath('/decoders/basis/').detectSupport(renderer);
    const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
    const load = async (name: string) =>
      (await loader.loadAsync('/world-assets/models/football-locker/' + name + '.glb')).scene;
    const place = (model: THREE.Object3D, size: THREE.Vector3, x: number, floor: number, z: number) => {
      fitModel(model, size, new THREE.Vector3(x, floor, z));
      locker.add(model);
    };
    const jerseyReady = load('jersey-hanger')
      .then((model) => {
        // The model includes the garment and hanger as one piece, with its hook meeting the rail.
        place(model, new THREE.Vector3(0.8, 1.04, 0.18), 0, 0.99, 0.47);
        jersey.visible = false;
        try {
          addClubPrint(locker, model);
        } catch (error) {
          console.warn('Trikotdruck konnte nicht erstellt werden:', error);
        }
      })
      .catch((error) => console.warn('Trikotmodell konnte nicht geladen werden:', error));
    const bootsReady = load('cleat')
      .then((model) => {
        const other = model.clone();
        model.rotation.y = -0.1;
        other.rotation.y = 0.1;
        place(model, new THREE.Vector3(0.22, 0.26, 0.37), -0.29, 0.16, 0.49);
        place(other, new THREE.Vector3(0.22, 0.26, 0.37), 0.29, 0.16, 0.49);
        boots.visible = false;
      })
      .catch((error) => console.warn('Schuhmodell konnte nicht geladen werden:', error));
    const ballReady = load('football')
      .then((model) => {
        this.onBallModel?.(model.clone());
        place(model, new THREE.Vector3(0.25, 0.25, 0.25), 0.38, 0.56, 0.46);
        ball.visible = false;
      })
      .catch((error) => console.warn('Fussballmodell konnte nicht geladen werden:', error));
    void Promise.all([jerseyReady, bootsReady, ballReady]).finally(() => ktx2.dispose());
  }
}

function lockerMaterials(): LockerMaterials {
  const textureLoader = new THREE.TextureLoader();
  const loadMetal = (name: string, color = false) => {
    const map = textureLoader.load('/world-assets/models/football-locker/metal_' + name + '.jpg');
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    if (color) map.colorSpace = THREE.SRGBColorSpace;
    return map;
  };
  const metalMap = loadMetal('diff', true),
    normalMap = loadMetal('nor_gl'),
    roughnessMap = loadMetal('rough');
  const painted = new THREE.MeshStandardMaterial({
    map: metalMap,
    normalMap,
    roughnessMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    color: 0xffffff,
    roughness: 0.8,
    metalness: 0.22,
  });
  const interior = new THREE.MeshStandardMaterial({
    map: metalMap,
    normalMap,
    roughnessMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    color: 0xadb6a5,
    roughness: 0.9,
    metalness: 0.15,
  });
  const edge = new THREE.MeshStandardMaterial({ color: 0x34483f, roughness: 0.65, metalness: 0.55 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xa4aba1, roughness: 0.4, metalness: 0.75 });
  const tape = new THREE.MeshStandardMaterial({ color: 0xc9c6ae, transparent: true, opacity: 0.72, roughness: 0.9 });
  return { painted, interior, edge, steel, tape };
}

function addCabinet(locker: THREE.Group, { painted, interior, edge, steel }: LockerMaterials) {
  // Thin metal panels, shelves, feet, a rail and fasteners give the locker depth.
  addBox(locker, cabinetWidth, 2.46, 0.045, painted, 0, 1.34, 0.02, 0.015);
  addBox(locker, 0.055, 2.46, 0.68, painted, -0.8, 1.34, 0.34, 0.012);
  addBox(locker, 0.055, 2.46, 0.68, painted, 0.8, 1.34, 0.34, 0.012);
  for (const y of [0.13, 0.53, 2.18, 2.56]) addBox(locker, 1.58, 0.055, 0.66, painted, 0, y, 0.34, 0.01);
  addBox(locker, 1.5, 1.58, 0.014, interior, 0, 1.35, 0.05);
  addBox(locker, 1.58, 0.12, 0.68, edge, 0, 0.08, 0.34, 0.015);
  for (const x of [-0.64, 0.64]) addBox(locker, 0.12, 0.08, 0.48, edge, x, 0.04, 0.34, 0.015);
  addCylinder(locker, 0.018, 1.38, steel, 0, 2.02, 0.47, Math.PI / 2);
  // Shelf brackets, folded edges and the rail mount make the interior read like real sheet metal.
  for (const x of [-0.72, 0.72]) {
    addBox(locker, 0.035, 1.45, 0.035, edge, x, 1.35, 0.1, 0.006);
    for (const y of [0.58, 2.14])
      for (const z of [0.16, 0.55]) addBox(locker, 0.06, 0.045, 0.09, steel, x, y, z, 0.008);
    addBox(locker, 0.045, 0.12, 0.12, steel, x, 2.02, 0.47, 0.012);
  }
  for (const y of [0.57, 2.21]) addBox(locker, 1.48, 0.025, 0.035, edge, 0, y, 0.63, 0.006);
  const { canvas: nameCanvas, ctx: nc } = createCanvas(512, 128);
  nc.fillStyle = '#e2ddc9';
  nc.fillRect(0, 0, 512, 128);
  nc.fillStyle = '#263b2f';
  nc.font = '700 58px system-ui';
  nc.textAlign = 'center';
  nc.fillText('FC BRUGG', 256, 83);
  addBox(locker, 0.58, 0.17, 0.02, steel, 0, 2.36, 0.67, 0.008);
  const nameplate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.12),
    new THREE.MeshBasicMaterial({ map: canvasTexture(nameCanvas, 1) }),
  );
  nameplate.position.set(0, 2.36, 0.682);
  locker.add(nameplate);
  for (const x of [-0.73, 0.73])
    for (const y of [0.25, 2.43]) {
      const screw = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), steel);
      screw.position.set(x, y, 0.68);
      screw.scale.z = 0.3;
      locker.add(screw);
    }
}

// Both doors are built alike and mirrored; `side` is -1 for the left and 1 for the right one.
function addDoor(
  locker: THREE.Group,
  { painted, edge, steel, tape }: LockerMaterials,
  side: -1 | 1,
  poster: THREE.Texture,
) {
  const door = new THREE.Group();
  door.position.set((side * cabinetWidth) / 2, 0, 0.66);
  locker.add(door);
  addBox(door, doorWidth, doorHeight, 0.045, painted, (side * doorWidth) / 2, 1.34, 0, 0.015);
  for (const y of [0.28, 2.4]) {
    addBox(door, 0.77, 0.022, 0.017, edge, side * 0.405, y, 0.029, 0.006);
    addCylinder(locker, 0.025, 0.12, steel, side * 0.81, y, 0.66);
  }
  // Vents and a handle, inside and outside.
  for (const face of [1, -1]) {
    for (let i = 0; i < 5; i++)
      addBox(door, 0.32, 0.012, 0.007, edge, side * 0.4, 2.25 - i * 0.043, face * 0.027, 0.003);
    addBox(door, 0.045, 0.22, 0.04, steel, side * 0.69, 1.28, face * 0.045, 0.012);
  }
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.65, 0.98),
    new THREE.MeshStandardMaterial({ map: poster, roughness: 1 }),
  );
  paper.position.set(side * 0.405, 1.45, 0.027);
  door.add(paper);
  for (const [x, tilt] of [
    [0.18, -0.12],
    [0.63, 0.13],
  ])
    addBox(door, 0.15, 0.05, 0.004, tape, side * x, 1.96, 0.032).rotation.z = side * tilt;
  return door;
}

function addClubPrint(locker: THREE.Object3D, model: THREE.Object3D) {
  const garment = model.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined;
  if (!garment) throw new Error('Trikotgeometrie nicht gefunden');
  const { canvas, ctx } = createCanvas(1024, 1024);
  // Fine diagonal lines echo the white match shirt in the FC Brugg photos.
  ctx.strokeStyle = 'rgba(49, 57, 58, .22)';
  ctx.lineWidth = 1.4;
  for (let offset = -1024; offset < 2048; offset += 54) {
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + 1024, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(offset + 1024, 0);
    ctx.lineTo(offset, 1024);
    ctx.stroke();
  }
  const printTexture = canvasTexture(canvas);
  const crest = new Image();
  crest.onload = () => {
    ctx.drawImage(crest, 650, 45, 180, 215);
    printTexture.needsUpdate = true;
  };
  crest.src = '/world-assets/fc-brugg/crest.png';
  locker.updateWorldMatrix(true, false);
  garment.updateWorldMatrix(true, false);
  const position = locker.localToWorld(new THREE.Vector3(0, 1.42, 0.47));
  const orientation = new THREE.Euler().setFromQuaternion(locker.getWorldQuaternion(new THREE.Quaternion()));
  const size = new THREE.Vector3(0.5, 0.62, 0.34).multiplyScalar(locker.scale.x);
  const geometry = new DecalGeometry(garment, position, orientation, size);
  geometry.applyMatrix4(locker.matrixWorld.clone().invert());
  const material = new THREE.MeshStandardMaterial({
    map: printTexture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  locker.add(new THREE.Mesh(geometry, material));
}
