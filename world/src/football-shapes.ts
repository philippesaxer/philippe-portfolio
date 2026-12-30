import * as THREE from 'three';
import { addBox, canvasTexture, createCanvas, randomFrom } from '../../three-helpers';

// Simple built-in versions of the locker's contents. They stay visible if a model cannot be loaded.

export function addCylinder(
  parent: THREE.Object3D,
  radius: number,
  length: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotation = 0,
) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 16), material);
  mesh.position.set(x, y, z);
  mesh.rotation.z = rotation;
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function fabricTexture() {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = '#d2d2d2';
  ctx.fillRect(0, 0, 512, 512);
  const random = randomFrom(4321);
  for (let i = 0; i < 18000; i++) {
    const x = random() * 512,
      y = random() * 512;
    ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)';
    ctx.fillRect(x, y, 0.7, 2 + random() * 3);
  }
  const map = canvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

// A wooden hanger sits inside the shoulders; its curved metal hook wraps over the rail.
export function builtInJersey(steel: THREE.Material) {
  const jersey = new THREE.Group();
  const hangerWood = new THREE.MeshStandardMaterial({ color: 0xa68a68, roughness: 0.72 });
  const hangerPart = (a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) => {
    const direction = b.clone().sub(a);
    const piece = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 12), material);
    piece.position.copy(a).add(b).multiplyScalar(0.5);
    piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    piece.castShadow = true;
    jersey.add(piece);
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
  jersey.add(hook);
  const jerseyMaterial = new THREE.MeshStandardMaterial({
    color: 0xe6e8e3,
    map: fabricTexture(),
    roughness: 0.94,
    side: THREE.DoubleSide,
  });
  const jerseyDetail = new THREE.MeshStandardMaterial({ color: 0xadb6b2, roughness: 0.95 });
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
  jersey.add(shirt);
  for (const x of [-0.18, 0.18]) addBox(jersey, 0.018, 0.74, 0.004, jerseyDetail, x, 1.29, 0.369);
  const { canvas: badgeCanvas, ctx } = createCanvas(512, 128);
  ctx.fillStyle = '#26312e';
  ctx.font = '700 48px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('FC BRUGG', 256, 83, 480);
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.075),
    new THREE.MeshBasicMaterial({ map: canvasTexture(badgeCanvas, 1), transparent: true }),
  );
  badge.position.set(0, 1.51, 0.371);
  jersey.add(badge);
  return jersey;
}

// Leather boots, laces and studs rest on the lower shelf.
export function builtInBoots() {
  const boots = new THREE.Group();
  const cream = new THREE.MeshStandardMaterial({ color: 0xe7e5d8, roughness: 0.9 });
  const shoeDark = new THREE.MeshStandardMaterial({ color: 0x202c30, roughness: 0.75 });
  const shoeSole = new THREE.MeshStandardMaterial({ color: 0xc2bbaa, roughness: 0.88 });
  for (const x of [-0.29, 0.29]) {
    const boot = new THREE.Group();
    boot.position.set(x, 0.17, 0.35);
    boots.add(boot);
    addBox(boot, 0.22, 0.055, 0.37, shoeSole, 0, 0.03, 0.025, 0.025);
    const upper = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), shoeDark);
    upper.scale.set(0.105, 0.075, 0.18);
    upper.position.set(0, 0.1, 0.025);
    upper.castShadow = true;
    boot.add(upper);
    addBox(boot, 0.17, 0.12, 0.13, shoeDark, 0, 0.13, -0.09, 0.045);
    for (let i = 0; i < 4; i++) addBox(boot, 0.11, 0.009, 0.012, cream, 0, 0.17 - i * 0.006, -0.035 + i * 0.045, 0.004);
    for (const sx of [-0.065, 0.065])
      for (const z of [-0.09, 0.11]) addCylinder(boot, 0.018, 0.025, shoeDark, sx, -0.005, z);
  }
  return boots;
}

// A stitched football on the middle shelf, with dark panels following the surface.
export function builtInBall() {
  const cream = new THREE.MeshStandardMaterial({ color: 0xe7e5d8, roughness: 0.9 });
  const ball = new THREE.Group();
  ball.position.set(0.38, 0.73, 0.43);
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
  return ball;
}
