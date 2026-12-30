import { fitCanvasText } from '../../canvas-text.js';
import { t } from '../../i18n.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addWovenRug, upgradeFurnishings } from './furnishings';

// Furnish the edges of the room, leaving the stations and central paths open.
export function addDecor(scene: THREE.Scene): Promise<void> {
  const wood = new THREE.MeshStandardMaterial({ color: 0x80644a, roughness: 0.8 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x344637, roughness: 0.82 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb5a27b, roughness: 0.4, metalness: 0.65 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xd9d7c3, roughness: 0.9 });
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

  addWovenRug(scene);

  // A bookshelf against the left wall; books sit directly on each shelf.
  const shelf = new THREE.Group();
  shelf.position.set(-5.62, 0, 4.05);
  shelf.scale.setScalar(1.22);
  scene.add(shelf);
  box(shelf, 0.07, 2.45, 1.9, darkWood, -0.34, 1.225, 0, 0.015);
  for (const y of [0.16, 0.72, 1.28, 1.84, 2.42]) box(shelf, 0.76, 0.075, 1.96, wood, 0.01, y, 0, 0.015);
  box(shelf, 0.76, 2.4, 0.075, wood, 0.01, 1.23, -0.92);
  box(shelf, 0.76, 2.4, 0.075, wood, 0.01, 1.23, 0.92);
  const bookColors = [0x9a765c, 0x667e6b, 0xc6b89a, 0x394f45, 0x977f66, 0x758a73];
  for (let level = 0; level < 3; level++) {
    for (let i = 0; i < 9; i++) {
      const height = 0.28 + ((i + level * 2) % 4) * 0.035;
      const material = new THREE.MeshStandardMaterial({
        color: bookColors[(i + level * 2) % bookColors.length],
        roughness: 0.9,
      });
      box(
        shelf,
        0.38,
        height,
        0.12,
        material,
        0.13,
        0.16 + level * 0.56 + 0.0375 + height / 2,
        -0.73 + i * 0.16,
        0.006,
      );
    }
  }
  // The small pot rests on the top shelf.
  box(shelf, 0.3, 0.16, 0.3, cream, 0.12, 2.5375, -0.42, 0.025);
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0x6d946b : 0x4b7652, roughness: 1 }),
    );
    leaf.position.set(0.12 + Math.sin(i * 2.4) * 0.11, 2.68 + (i % 3) * 0.05, -0.42 + Math.cos(i * 2.4) * 0.11);
    leaf.scale.set(0.7, 1.5, 0.65);
    shelf.add(leaf);
  }

  // Bench and cushions are grounded at the back wall, beside the project board.
  const bench = new THREE.Group();
  bench.position.set(3.55, 0, 5.65);
  bench.scale.setScalar(1.62);
  scene.add(bench);
  box(bench, 1.85, 0.16, 0.82, wood, 0, 0.47, 0, 0.06);
  for (const x of [-0.72, 0.72]) for (const z of [-0.28, 0.28]) box(bench, 0.1, 0.4, 0.1, darkWood, x, 0.2, z, 0.02);
  const cushion = new THREE.MeshStandardMaterial({ color: 0x96aa8b, roughness: 1 });
  for (const x of [-0.44, 0.44]) box(bench, 0.78, 0.13, 0.7, cushion, x, 0.615, 0, 0.065);
  box(bench, 1.82, 0.42, 0.12, darkWood, 0, 0.75, 0.35, 0.04);

  const plant = (x: number, z: number, scale = 1) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.scale.setScalar(scale);
    scene.add(group);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.19, 0.46, 20),
      new THREE.MeshStandardMaterial({ color: 0x92745e, roughness: 0.95 }),
    );
    pot.position.y = 0.23;
    pot.castShadow = true;
    pot.receiveShadow = true;
    group.add(pot);
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.245, 0.02, 20),
      new THREE.MeshStandardMaterial({ color: 0x322c22, roughness: 1 }),
    );
    soil.position.y = 0.465;
    group.add(soil);
    for (let i = 0; i < 9; i++) {
      const angle = (i * Math.PI * 2) / 9;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 16, 12),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0x568358 : 0x416e49, roughness: 0.92 }),
      );
      leaf.position.set(Math.cos(angle) * 0.2, 0.82 + (i % 3) * 0.09, Math.sin(angle) * 0.2);
      leaf.scale.set(0.65, 2.6, 0.45);
      leaf.rotation.z = -Math.cos(angle) * 0.55;
      leaf.rotation.x = Math.sin(angle) * 0.55;
      leaf.castShadow = true;
      group.add(leaf);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.45, 8), darkWood);
      stem.position.set(Math.cos(angle) * 0.06, 0.68, Math.sin(angle) * 0.06);
      group.add(stem);
    }
    return group;
  };
  const plants = [plant(5.15, -4.7, 1.65), plant(-5.15, -4.75, 1.65)];
  const furnishingsReady = upgradeFurnishings(scene, { shelf, bench, plants });

  // Football gallery beside the locker, facing into the room.
  const gallery = new THREE.Group();
  gallery.position.set(6.055, 0, 4.05);
  gallery.rotation.y = -Math.PI / 2;
  scene.add(gallery);
  const frame = new THREE.MeshStandardMaterial({ color: 0x382f27, roughness: 0.68 });
  const mat = new THREE.MeshStandardMaterial({ color: 0xe7e1ce, roughness: 0.95 });
  const paths = ['action.webp', 'portrait.webp', 'match.webp'];
  const loader = new THREE.TextureLoader();
  const photoLoads = paths.map((path, index) => {
    const x = (index - 1) * 1.0;
    box(gallery, 0.85, 1.18, 0.07, frame, x, 2.15, 0, 0.015);
    box(gallery, 0.79, 1.12, 0.012, mat, x, 2.15, 0.041);
    return new Promise<void>((resolve) => {
      const timeout = window.setTimeout(() => {
        console.warn('Foto lädt verzögert:', path);
        resolve();
      }, 8000);
      loader.load(
        '/world-assets/fc-brugg/' + path,
        (texture) => {
          window.clearTimeout(timeout);
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = 8;
          const photo = new THREE.Mesh(
            new THREE.PlaneGeometry(0.72, 0.96),
            new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
          );
          photo.position.set(x, 2.15, 0.048);
          gallery.add(photo);
          resolve();
        },
        undefined,
        () => {
          window.clearTimeout(timeout);
          console.warn('Foto konnte nicht geladen werden:', path);
          resolve();
        },
      );
    });
  });
  box(gallery, 2.85, 0.47, 0.07, darkWood, 0, 1.24, 0, 0.025);
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#233b2d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#bcd2b2';
  ctx.font = '700 46px system-ui';
  fitCanvasText(ctx, t('FUSSBALL / FC BRUGG'), 85, 105, 1880);
  ctx.fillStyle = '#f3f1e6';
  ctx.font = '600 68px system-ui';
  fitCanvasText(ctx, t('Ich spiele mit Leidenschaft Fussball beim FC Brugg.'), 85, 235, 1880);
  const label = new THREE.CanvasTexture(canvas);
  label.colorSpace = THREE.SRGBColorSpace;
  label.anisotropy = 8;
  const labelMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.74, 0.4),
    new THREE.MeshBasicMaterial({ map: label, toneMapped: false }),
  );
  labelMesh.position.set(0, 1.24, 0.038);
  gallery.add(labelMesh);
  const pictureLight = new THREE.PointLight(0xffe7c5, 8, 5, 2);
  pictureLight.position.set(4.65, 2.8, 4.05);
  scene.add(pictureLight);

  return Promise.all([...photoLoads, furnishingsReady]).then(() => undefined);
}
