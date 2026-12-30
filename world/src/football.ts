import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { t } from '../../i18n.js';

// The open locker sits against the right wall, beside the FC Brugg photographs.
const openAngle = 0.58,
  ajarAngle = 2.45;
export class FootballArea {
  onBallModel?: (model: THREE.Object3D) => void;
  private doors: THREE.Group[] = [];
  private doorOpen = 0;
  private doorTarget = 0;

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
  constructor(scene: THREE.Object3D, renderer: THREE.WebGLRenderer) {
    const locker = new THREE.Group();
    locker.position.set(5.99, 0, 0);
    locker.rotation.y = -Math.PI / 2;
    locker.scale.setScalar(1.18);
    scene.add(locker);

    // The two doors cover the cabinet width with a small seam when closed.
    const cabinetWidth = 1.64,
      doorSeam = 0.004;
    const hingeOffset = cabinetWidth / 2,
      doorWidth = (cabinetWidth - doorSeam) / 2;
    const doorAngle = openAngle,
      doorHeight = 2.42;

    const box = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      radius = 0,
    ) => {
      const mesh = new THREE.Mesh(
        radius ? new RoundedBoxGeometry(w, h, d, 3, radius) : new THREE.BoxGeometry(w, h, d),
        material,
      );
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const cylinder = (
      parent: THREE.Object3D,
      radius: number,
      length: number,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      rotation = 0,
    ) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 16), material);
      mesh.position.set(x, y, z);
      mesh.rotation.z = rotation;
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const texture = (kind: 'metal' | 'fabric') => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = kind === 'metal' ? '#839183' : '#d2d2d2';
      ctx.fillRect(0, 0, 512, 512);
      let seed = kind === 'metal' ? 1241 : 4321;
      const random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (let i = 0; i < (kind === 'metal' ? 8000 : 18000); i++) {
        const x = random() * 512,
          y = random() * 512;
        ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)';
        ctx.fillRect(x, y, kind === 'metal' ? 1 + random() * 2 : 0.7, kind === 'metal' ? 1 : 2 + random() * 3);
      }
      if (kind === 'metal')
        for (let i = 0; i < 35; i++) {
          ctx.strokeStyle = 'rgba(35,40,30,.08)';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          const x = random() * 512,
            y = random() * 512;
          ctx.moveTo(x, y);
          ctx.lineTo(x + random() * 20, y + random() * 3);
          ctx.stroke();
        }
      const map = new THREE.CanvasTexture(canvas);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      return map;
    };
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
    const fabricMap = texture('fabric');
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
    const jerseyMaterial = new THREE.MeshStandardMaterial({
      color: 0xe6e8e3,
      map: fabricMap,
      roughness: 0.94,
      side: THREE.DoubleSide,
    });
    const jerseyDetail = new THREE.MeshStandardMaterial({ color: 0xadb6b2, roughness: 0.95 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xe7e5d8, roughness: 0.9 });
    const shoeDark = new THREE.MeshStandardMaterial({ color: 0x202c30, roughness: 0.75 });
    const shoeSole = new THREE.MeshStandardMaterial({ color: 0xc2bbaa, roughness: 0.88 });

    // Thin metal panels, shelves, feet, a rail and fasteners give the locker depth.
    box(locker, cabinetWidth, 2.46, 0.045, painted, 0, 1.34, 0.02, 0.015);
    box(locker, 0.055, 2.46, 0.68, painted, -0.8, 1.34, 0.34, 0.012);
    box(locker, 0.055, 2.46, 0.68, painted, 0.8, 1.34, 0.34, 0.012);
    for (const y of [0.13, 0.53, 2.18, 2.56]) box(locker, 1.58, 0.055, 0.66, painted, 0, y, 0.34, 0.01);
    box(locker, 1.5, 1.58, 0.014, interior, 0, 1.35, 0.05);
    box(locker, 1.58, 0.12, 0.68, edge, 0, 0.08, 0.34, 0.015);
    for (const x of [-0.64, 0.64]) box(locker, 0.12, 0.08, 0.48, edge, x, 0.04, 0.34, 0.015);
    cylinder(locker, 0.018, 1.38, steel, 0, 2.02, 0.47, Math.PI / 2);
    // Shelf brackets, folded edges and the rail mount make the interior read like real sheet metal.
    for (const x of [-0.72, 0.72]) {
      box(locker, 0.035, 1.45, 0.035, edge, x, 1.35, 0.1, 0.006);
      for (const y of [0.58, 2.14]) for (const z of [0.16, 0.55]) box(locker, 0.06, 0.045, 0.09, steel, x, y, z, 0.008);
      box(locker, 0.045, 0.12, 0.12, steel, x, 2.02, 0.47, 0.012);
    }
    for (const y of [0.57, 2.21]) box(locker, 1.48, 0.025, 0.035, edge, 0, y, 0.63, 0.006);
    const nameCanvas = document.createElement('canvas');
    nameCanvas.width = 512;
    nameCanvas.height = 128;
    const nc = nameCanvas.getContext('2d')!;
    nc.fillStyle = '#e2ddc9';
    nc.fillRect(0, 0, 512, 128);
    nc.fillStyle = '#263b2f';
    nc.font = '700 58px system-ui';
    nc.textAlign = 'center';
    nc.fillText('FC BRUGG', 256, 83);
    const nameTexture = new THREE.CanvasTexture(nameCanvas);
    nameTexture.colorSpace = THREE.SRGBColorSpace;
    box(locker, 0.58, 0.17, 0.02, steel, 0, 2.36, 0.67, 0.008);
    const nameplate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.12),
      new THREE.MeshBasicMaterial({ map: nameTexture }),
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

    // The open door carries a paper poster on the inside.
    const door = new THREE.Group();
    door.position.set(-hingeOffset, 0, 0.66);
    door.rotation.y = doorAngle;
    locker.add(door);
    box(door, doorWidth, doorHeight, 0.045, painted, -doorWidth / 2, 1.34, 0, 0.015);
    for (const y of [0.28, 2.4]) {
      box(door, 0.77, 0.022, 0.017, edge, -0.405, y, 0.029, 0.006);
      cylinder(locker, 0.025, 0.12, steel, -0.81, y, 0.66);
    }
    for (let i = 0; i < 5; i++) box(door, 0.32, 0.012, 0.007, edge, -0.4, 2.25 - i * 0.043, 0.027, 0.003);
    box(door, 0.045, 0.22, 0.04, steel, -0.69, 1.28, 0.045, 0.012);

    const poster = document.createElement('canvas');
    poster.width = 768;
    poster.height = 1152;
    const c = poster.getContext('2d')!;
    c.fillStyle = '#e8e1ce';
    c.fillRect(0, 0, poster.width, poster.height);
    c.strokeStyle = '#c2b9a2';
    c.lineWidth = 5;
    c.strokeRect(22, 22, 724, 1108);
    c.fillStyle = '#284536';
    c.fillRect(48, 48, 672, 20);
    c.fillStyle = '#657b61';
    c.font = '700 34px system-ui';
    c.textAlign = 'center';
    c.fillText(t('FUSSBALL / FC BRUGG'), 384, 170, 620);
    c.fillStyle = '#20392d';
    c.font = '700 78px Georgia';
    c.fillText(t('FUSSBALL'), 384, 312, 625);
    c.font = '700 64px Georgia';
    c.fillText(t('IST MEIN HOBBY'), 384, 410, 625);
    c.strokeStyle = '#a4ad96';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(145, 470);
    c.lineTo(623, 470);
    c.stroke();
    c.fillStyle = '#536452';
    c.font = '500 34px system-ui';
    c.fillText(t('Ich spiele mit Leidenschaft'), 384, 565, 600);
    c.fillText(t('Fussball beim FC Brugg.'), 384, 620, 600);
    // An illustrated pitch turns the lower half into a football poster.
    c.fillStyle = '#526f56';
    c.fillRect(118, 710, 532, 282);
    c.strokeStyle = '#e3e6d5';
    c.lineWidth = 5;
    c.strokeRect(137, 729, 494, 244);
    c.beginPath();
    c.moveTo(384, 729);
    c.lineTo(384, 973);
    c.stroke();
    c.beginPath();
    c.arc(384, 851, 50, 0, Math.PI * 2);
    c.stroke();
    c.strokeRect(137, 785, 70, 132);
    c.strokeRect(561, 785, 70, 132);
    c.fillStyle = '#e3e6d5';
    c.beginPath();
    c.arc(384, 851, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#284536';
    c.fillRect(48, 1084, 672, 20);
    const posterTexture = new THREE.CanvasTexture(poster);
    posterTexture.colorSpace = THREE.SRGBColorSpace;
    posterTexture.anisotropy = 8;
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.98),
      new THREE.MeshStandardMaterial({ map: posterTexture, roughness: 1 }),
    );
    paper.position.set(-0.405, 1.45, 0.027);
    door.add(paper);
    const tape = new THREE.MeshStandardMaterial({ color: 0xc9c6ae, transparent: true, opacity: 0.72, roughness: 0.9 });
    for (const x of [-0.63, -0.18]) {
      const strip = box(door, 0.15, 0.05, 0.004, tape, x, 1.96, 0.032);
      strip.rotation.z = x < -0.4 ? -0.13 : 0.12;
    }

    // Open the second door at the same angle, mirrored across the locker.
    const gameDoor = new THREE.Group();
    gameDoor.name = 'football-game-door';
    gameDoor.position.set(hingeOffset, 0, 0.66);
    gameDoor.rotation.y = -doorAngle;
    locker.add(gameDoor);
    box(gameDoor, doorWidth, doorHeight, 0.045, painted, doorWidth / 2, 1.34, 0, 0.015);
    for (const y of [0.28, 2.4]) {
      box(gameDoor, 0.77, 0.022, 0.017, edge, 0.405, y, 0.029, 0.006);
      cylinder(locker, 0.025, 0.12, steel, 0.81, y, 0.66);
    }
    for (let i = 0; i < 5; i++) box(gameDoor, 0.32, 0.012, 0.007, edge, 0.4, 2.25 - i * 0.043, 0.027, 0.003);
    box(gameDoor, 0.045, 0.22, 0.04, steel, 0.69, 1.28, 0.045, 0.012);

    const gamePoster = document.createElement('canvas');
    gamePoster.width = 768;
    gamePoster.height = 1152;
    const g = gamePoster.getContext('2d')!;
    g.fillStyle = '#eee8d9';
    g.fillRect(0, 0, 768, 1152);
    g.strokeStyle = '#c7bda6';
    g.lineWidth = 5;
    g.strokeRect(22, 22, 724, 1108);
    g.fillStyle = '#1b2931';
    g.fillRect(48, 48, 672, 16);
    g.textAlign = 'center';
    g.fillStyle = '#687a70';
    g.font = '700 34px system-ui';
    g.fillText(t('GEMEINSAM ENTWICKELT'), 384, 145, 630);
    g.fillStyle = '#1b2931';
    g.font = '900 86px system-ui';
    g.fillText('GOOFY AHH', 384, 277, 640);
    g.font = '900 80px system-ui';
    g.fillText('PENALTIES', 384, 376, 640);
    g.fillStyle = '#d1aa46';
    g.fillRect(264, 423, 240, 8);
    g.fillStyle = '#263a34';
    g.font = '600 49px system-ui';
    g.fillText(t('Gemeinsam mit'), 384, 525, 620);
    g.fillText(t('meinem Kollegen'), 384, 590, 620);
    g.fillText(t('entwickelt.'), 384, 655, 620);
    g.fillStyle = '#1b2931';
    g.font = '750 38px system-ui';
    g.fillText('PHILIPPE SAXER', 384, 752, 620);
    g.fillText('& FLORIAN HALTER', 384, 810, 620);
    // A small controller icon identifies the project as a game.
    g.strokeStyle = '#647d6c';
    g.lineWidth = 9;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(278, 900);
    g.lineTo(490, 900);
    g.quadraticCurveTo(526, 900, 540, 934);
    g.lineTo(557, 984);
    g.quadraticCurveTo(565, 1014, 540, 1018);
    g.lineTo(487, 986);
    g.lineTo(281, 986);
    g.lineTo(228, 1018);
    g.quadraticCurveTo(203, 1014, 211, 984);
    g.lineTo(228, 934);
    g.quadraticCurveTo(242, 900, 278, 900);
    g.stroke();
    g.beginPath();
    g.moveTo(270, 944);
    g.lineTo(318, 944);
    g.moveTo(294, 920);
    g.lineTo(294, 968);
    g.stroke();
    g.fillStyle = '#647d6c';
    for (const [x, y] of [
      [459, 933],
      [488, 954],
    ]) {
      g.beginPath();
      g.arc(x, y, 8, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#1b2931';
    g.fillRect(48, 1084, 672, 20);
    const gamePosterTexture = new THREE.CanvasTexture(gamePoster);
    gamePosterTexture.colorSpace = THREE.SRGBColorSpace;
    gamePosterTexture.anisotropy = 8;
    const gamePaper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.98),
      new THREE.MeshStandardMaterial({ map: gamePosterTexture, roughness: 1 }),
    );
    gamePaper.name = 'football-hobby-poster';
    gamePaper.position.set(0.405, 1.45, 0.027);
    gameDoor.add(gamePaper);
    // Keep both doors in place while swapping their poster designs.
    paper.material.map = gamePosterTexture;
    paper.material.needsUpdate = true;
    paper.name = 'football-game-poster';
    gamePaper.material.map = posterTexture;
    gamePaper.material.needsUpdate = true;
    for (const x of [0.18, 0.63]) {
      const strip = box(gameDoor, 0.15, 0.05, 0.004, tape, x, 1.96, 0.032);
      strip.rotation.z = x < 0.4 ? -0.12 : 0.13;
    }

    // The outside is visible while the doors stand ajar: vents and a handle on each.
    for (const [panel, side] of [
      [door, -1],
      [gameDoor, 1],
    ] as const) {
      for (let i = 0; i < 5; i++) box(panel, 0.32, 0.012, 0.007, edge, side * 0.4, 2.25 - i * 0.043, -0.027, 0.003);
      box(panel, 0.045, 0.22, 0.04, steel, side * 0.69, 1.28, -0.045, 0.012);
    }
    this.doors = [door, gameDoor];
    this.updateDoors(0, 0, 0, true);

    // Keep built-in shapes available if a model cannot be loaded.
    const jerseyFallback = new THREE.Group(),
      bootsFallback = new THREE.Group(),
      ballFallback = new THREE.Group();
    locker.add(jerseyFallback, bootsFallback, ballFallback);

    // A hanger and a fabric jersey occupy the main compartment.
    // A wooden hanger sits inside the shoulders; its curved metal hook wraps over the rail.
    const hangerFallback = new THREE.Group();
    locker.add(hangerFallback);
    const hangerWood = new THREE.MeshStandardMaterial({ color: 0xa68a68, roughness: 0.72 });
    const hangerPart = (a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) => {
      const direction = b.clone().sub(a);
      const piece = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 12), material);
      piece.position.copy(a).add(b).multiplyScalar(0.5);
      piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      piece.castShadow = true;
      hangerFallback.add(piece);
    };
    const left = new THREE.Vector3(-0.32, 1.76, 0.31),
      middle = new THREE.Vector3(0, 1.88, 0.31),
      right = new THREE.Vector3(0.32, 1.76, 0.31);
    hangerPart(left, middle, 0.018, hangerWood);
    hangerPart(middle, right, 0.018, hangerWood);
    hangerPart(left, right, 0.012, hangerWood);
    const hookPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.87, 0.31),
      new THREE.Vector3(0, 1.96, 0.32),
      new THREE.Vector3(0, 2.04, 0.4),
      new THREE.Vector3(0, 2.05, 0.47),
      new THREE.Vector3(0, 2.04, 0.5),
      new THREE.Vector3(0, 2.01, 0.5),
    ]);
    const hook = new THREE.Mesh(new THREE.TubeGeometry(hookPath, 32, 0.008, 8, false), steel);
    hook.castShadow = true;
    hangerFallback.add(hook);
    const shirtShape = new THREE.Shape();
    shirtShape.moveTo(-0.23, 1.77);
    shirtShape.lineTo(-0.4, 1.68);
    shirtShape.lineTo(-0.48, 1.48);
    shirtShape.lineTo(-0.32, 1.38);
    shirtShape.lineTo(-0.27, 1.48);
    shirtShape.lineTo(-0.27, 0.87);
    shirtShape.lineTo(0.27, 0.87);
    shirtShape.lineTo(0.27, 1.48);
    shirtShape.lineTo(0.32, 1.38);
    shirtShape.lineTo(0.48, 1.48);
    shirtShape.lineTo(0.4, 1.68);
    shirtShape.lineTo(0.23, 1.77);
    shirtShape.lineTo(0.12, 1.72);
    shirtShape.quadraticCurveTo(0, 1.62, -0.12, 1.72);
    shirtShape.closePath();
    const shirt = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shirtShape, {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 3,
      }),
      jerseyMaterial,
    );
    shirt.position.z = 0.3;
    shirt.castShadow = true;
    shirt.receiveShadow = true;
    jerseyFallback.add(shirt);
    for (const x of [-0.18, 0.18]) box(jerseyFallback, 0.018, 0.74, 0.004, jerseyDetail, x, 1.29, 0.369);
    const jerseyBadge = document.createElement('canvas');
    jerseyBadge.width = 512;
    jerseyBadge.height = 128;
    const jc = jerseyBadge.getContext('2d')!;
    jc.fillStyle = '#26312e';
    jc.font = '700 48px system-ui';
    jc.textAlign = 'center';
    jc.fillText('FC BRUGG', 256, 83, 480);
    const badgeMap = new THREE.CanvasTexture(jerseyBadge);
    badgeMap.colorSpace = THREE.SRGBColorSpace;
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.075),
      new THREE.MeshBasicMaterial({ map: badgeMap, transparent: true }),
    );
    badge.position.set(0, 1.51, 0.371);
    jerseyFallback.add(badge);

    // Leather boots, laces and studs rest on the lower shelf.
    for (const x of [-0.29, 0.29]) {
      const boot = new THREE.Group();
      boot.position.set(x, 0.17, 0.35);
      bootsFallback.add(boot);
      box(boot, 0.22, 0.055, 0.37, shoeSole, 0, 0.03, 0.025, 0.025);
      const upper = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), shoeDark);
      upper.scale.set(0.105, 0.075, 0.18);
      upper.position.set(0, 0.1, 0.025);
      upper.castShadow = true;
      boot.add(upper);
      box(boot, 0.17, 0.12, 0.13, shoeDark, 0, 0.13, -0.09, 0.045);
      for (let i = 0; i < 4; i++) box(boot, 0.11, 0.009, 0.012, cream, 0, 0.17 - i * 0.006, -0.035 + i * 0.045, 0.004);
      for (const sx of [-0.065, 0.065])
        for (const z of [-0.09, 0.11]) cylinder(boot, 0.018, 0.025, shoeDark, sx, -0.005, z);
    }

    // A stitched football on the middle shelf, with dark panels following the surface.
    const ball = new THREE.Group();
    ball.position.set(0.38, 0.73, 0.43);
    ballFallback.add(ball);
    const ballRadius = 0.17;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(ballRadius, 40, 28), cream);
    shell.castShadow = true;
    shell.receiveShadow = true;
    ball.add(shell);
    const panelMaterial = new THREE.MeshStandardMaterial({ color: 0x24302d, roughness: 0.8, side: THREE.DoubleSide });
    const directions = new THREE.IcosahedronGeometry(1, 0).getAttribute('position');
    const normals: THREE.Vector3[] = [];
    for (let i = 0; i < directions.count; i++) {
      const normal = new THREE.Vector3().fromBufferAttribute(directions, i).normalize();
      if (!normals.some((other) => other.distanceTo(normal) < 0.001)) normals.push(normal);
    }
    for (const normal of normals) {
      const panel = new THREE.Mesh(new THREE.CircleGeometry(0.052, 5), panelMaterial);
      panel.position.copy(normal.clone().multiplyScalar(ballRadius + 0.001));
      panel.lookAt(normal);
      ball.add(panel);
    }
    // Local CC0 models provide detailed cloth, leather and stitched panels.
    const ktx2 = new KTX2Loader().setTranscoderPath('/decoders/basis/').detectSupport(renderer);
    const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
    const fit = (model: THREE.Object3D, target: THREE.Vector3, x: number, bottom: number, z: number) => {
      model.updateMatrixWorld(true);
      let bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const scale = Math.min(target.x / size.x, target.y / size.y, target.z / size.z);
      if (!Number.isFinite(scale) || scale <= 0) throw new Error('Ungültige Modellmasse');
      model.scale.multiplyScalar(scale);
      model.updateMatrixWorld(true);
      bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      model.position.set(x - center.x, bottom - bounds.min.y, z - center.z);
      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      locker.add(model);
    };
    const load = async (name: string) => {
      const model = (await loader.loadAsync('/world-assets/models/football-locker/' + name + '.glb')).scene;
      model.name = 'locker-' + name;
      return model;
    };
    const addClubPrint = (model: THREE.Object3D) => {
      const garment = model.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined;
      if (!garment) throw new Error('Trikotgeometrie nicht gefunden');
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d')!;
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
      const printTexture = new THREE.CanvasTexture(canvas);
      printTexture.colorSpace = THREE.SRGBColorSpace;
      printTexture.anisotropy = 8;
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
      const print = new THREE.Mesh(geometry, material);
      print.name = 'fc-brugg-jersey-print';
      locker.add(print);
    };
    const jerseyReady = load('jersey-hanger')
      .then((model) => {
        // The model includes the garment and hanger as one piece, with its hook meeting the rail.
        fit(model, new THREE.Vector3(0.8, 1.04, 0.18), 0, 0.99, 0.47);
        jerseyFallback.visible = false;
        hangerFallback.visible = false;
        try {
          addClubPrint(model);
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
        fit(model, new THREE.Vector3(0.22, 0.26, 0.37), -0.29, 0.16, 0.49);
        fit(other, new THREE.Vector3(0.22, 0.26, 0.37), 0.29, 0.16, 0.49);
        bootsFallback.visible = false;
      })
      .catch((error) => console.warn('Schuhmodell konnte nicht geladen werden:', error));
    const ballReady = load('football')
      .then((model) => {
        this.onBallModel?.(model.clone());
        fit(model, new THREE.Vector3(0.25, 0.25, 0.25), 0.38, 0.56, 0.46);
        ballFallback.visible = false;
      })
      .catch((error) => console.warn('Fussballmodell konnte nicht geladen werden:', error));
    void Promise.all([jerseyReady, bootsReady, ballReady]).finally(() => ktx2.dispose());

    const softLight = new THREE.PointLight(0xffe3b6, 4, 4, 2);
    softLight.position.set(0, 2.4, 1.15);
    locker.add(softLight);
  }
}
