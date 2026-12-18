import * as THREE from 'three';
import { t } from '../../i18n.js';

// A miniature stadium celebrates football as a hobby, with the gallery nearby.
export const FOOTBALL_OFFSET = -.8;

function turfTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3d784b'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(10,45,24,.17)' : 'rgba(180,225,150,.08)';
    ctx.fillRect(i * 64, 0, 64, 512);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export class FootballArea {
  constructor(scene: THREE.Object3D) {
    const dark = new THREE.MeshStandardMaterial({ color: 0x142531, roughness: .72, metalness: .15 });
    const concrete = new THREE.MeshStandardMaterial({ color: 0x6d7c78, roughness: .9 });
    const navy = new THREE.MeshStandardMaterial({ color: 0x192f4a, roughness: .75 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xf4ca45, roughness: .5, metalness: .25 });
    const white = new THREE.MeshBasicMaterial({ color: 0xe8f3dc });
    const lights = new THREE.MeshBasicMaterial({ color: 0xffedb4 });
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
    };

    // A raised display plinth makes the entire pitch and stands legible from the room.
    box(4.5, .25, 0, 4.5, .5, 4.0, dark);
    box(4.5, .505, 0, 4.42, .035, 3.92, gold);
    box(4.5, .535, 0, 4.36, .045, 3.86, concrete);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.92),
      new THREE.MeshStandardMaterial({ map: turfTexture(), roughness: 1 }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.set(4.5, .565, 0); pitch.receiveShadow = true; scene.add(pitch);
    const mark = (x: number, z: number, w: number, d: number) => box(x, .57, z, w, .006, d, white);
    for (const z of [-.92, .92]) mark(4.5, z, 2.92, .018);
    for (const x of [3.04, 5.96]) mark(x, 0, .018, 1.85);
    mark(4.5, 0, .018, 1.85);
    for (const x of [3.04, 5.96]) {
      const inward = x < 4.5 ? 1 : -1;
      for (const z of [-.51, .51]) mark(x + inward * .23, z, .46, .015);
      mark(x + inward * .46, 0, .015, 1.02);
    }
    const circle = new THREE.Mesh(new THREE.RingGeometry(.30, .315, 64), white);
    circle.rotation.x = -Math.PI / 2; circle.position.set(4.5, .574, 0); scene.add(circle);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(.025, 24), white);
    spot.rotation.x = -Math.PI / 2; spot.position.set(4.5, .575, 0); scene.add(spot);

    // Tiered stands wrap all four sides of the pitch, with blue and gold seats.
    const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(.10, .055, .075),
      new THREE.MeshStandardMaterial({ roughness: .7 }), 180);
    const seatTransform = new THREE.Object3D();
    const colors = [new THREE.Color(0x234b80), new THREE.Color(0xf2c944), new THREE.Color(0xe4e8df)];
    let index = 0;
    const seat = (x: number, y: number, z: number, angle: number, color: number) => {
      seatTransform.position.set(x, y, z); seatTransform.rotation.set(0, angle, 0); seatTransform.updateMatrix();
      seats.setMatrixAt(index, seatTransform.matrix); seats.setColorAt(index, colors[color % colors.length]); index++;
    };
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const z = side * (1.13 + row * .22), top = .65 + row * .13;
        box(4.5, (.55 + top) / 2, z, 3.12, top - .55, .22, navy);
        for (let column = 0; column < 20; column++) seat(3.09 + column * .148, top + .03, z, 0, column + row + (side > 0 ? 1 : 0));
      }
      box(4.5, 1.15, side * 1.38, 3.28, .055, .82, dark);
      box(4.5, 1.12, side * .99, 3.28, .035, .035, gold);
      for (const x of [2.96, 6.04]) box(x, .86, side * 1.72, .045, .57, .045, concrete);
      for (let row = 0; row < 3; row++) {
        const x = 4.5 + side * (1.62 + row * .19), top = .65 + row * .13;
        box(x, (.55 + top) / 2, 0, .19, top - .55, 1.95, navy);
        for (let column = 0; column < 10; column++) seat(x, top + .03, -.83 + column * .184, Math.PI / 2, column + row + 1);
      }
    }
    seats.instanceMatrix.needsUpdate = true;
    if (seats.instanceColor) seats.instanceColor.needsUpdate = true;
    seats.castShadow = true; seats.receiveShadow = true; scene.add(seats);

    // Four floodlight towers and an illuminated edge give the model a match-night feel.
    for (const x of [2.55, 6.45]) for (const side of [-1, 1]) {
      const z = side * 1.72;
      box(x, 1.1, z, .045, 1.1, .045, concrete);
      box(x, 1.69, z, .34, .16, .10, dark);
      for (let i = 0; i < 3; i++) box(x - .105 + i * .105, 1.69, z - side * .055, .065, .09, .012, lights);
    }
    const glow = new THREE.PointLight(0xffe7ab, 5, 5, 2);
    glow.position.set(4.5, 2.3, 0); scene.add(glow);

    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 200;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#142531'; ctx.fillRect(0, 0, 1024, 200);
    ctx.fillStyle = '#f4ca45'; ctx.fillRect(0, 0, 1024, 8);
    ctx.textAlign = 'center'; ctx.fillStyle = '#f6f3e8'; ctx.font = '700 68px system-ui';
    ctx.fillText(t('FUSSBALL / FC BRUGG'), 512, 125, 920);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.85, .36), new THREE.MeshBasicMaterial({ map: texture }));
    plaque.position.set(2.246, .26, 0); plaque.rotation.y = -Math.PI / 2; scene.add(plaque);
  }
}
