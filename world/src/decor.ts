import { fitCanvasText } from '../../canvas-text.js';
import { t } from '../../i18n.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addWovenRug, upgradeFurnishings } from './furnishings';

// Furnish the edges of the room, leaving the stations and central paths open.
export function addDecor(scene: THREE.Scene): Promise<void> {
  const wood = new THREE.MeshStandardMaterial({ color: 0x80644a, roughness: .8 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x344637, roughness: .82 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb5a27b, roughness: .4, metalness: .65 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xd9d7c3, roughness: .9 });
  const box = (parent: THREE.Object3D, w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, radius = 0) => {
    const mesh = new THREE.Mesh(radius ? new RoundedBoxGeometry(w, h, d, 3, radius) : new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };

  addWovenRug(scene);

  // A bookshelf against the left wall; books sit directly on each shelf.
  const shelf = new THREE.Group(); shelf.position.set(-5.62, 0, 4.05); shelf.scale.setScalar(1.22); scene.add(shelf);
  box(shelf, .07, 2.45, 1.9, darkWood, -.34, 1.225, 0, .015);
  for (const y of [.16, .72, 1.28, 1.84, 2.42]) box(shelf, .76, .075, 1.96, wood, .01, y, 0, .015);
  box(shelf, .76, 2.4, .075, wood, .01, 1.23, -.92);
  box(shelf, .76, 2.4, .075, wood, .01, 1.23, .92);
  const bookColors = [0x9a765c, 0x667e6b, 0xc6b89a, 0x394f45, 0x977f66, 0x758a73];
  for (let level = 0; level < 3; level++) {
    for (let i = 0; i < 9; i++) {
      const height = .28 + ((i + level * 2) % 4) * .035;
      const material = new THREE.MeshStandardMaterial({ color: bookColors[(i + level * 2) % bookColors.length], roughness: .9 });
      box(shelf, .38, height, .12, material, .13, .16 + level * .56 + .0375 + height / 2, -.73 + i * .16, .006);
    }
  }
  // The small pot rests on the top shelf.
  box(shelf, .3, .16, .3, cream, .12, 2.5375, -.42, .025);
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x6d946b : 0x4b7652, roughness: 1 }));
    leaf.position.set(.12 + Math.sin(i * 2.4) * .11, 2.68 + (i % 3) * .05, -.42 + Math.cos(i * 2.4) * .11); leaf.scale.set(.7, 1.5, .65); shelf.add(leaf);
  }

  // Bench and cushions are grounded at the back wall, beside the project board.
  const bench = new THREE.Group(); bench.position.set(3.55, 0, 5.65); bench.scale.setScalar(1.3); scene.add(bench);
  box(bench, 1.85, .16, .82, wood, 0, .47, 0, .06);
  for (const x of [-.72, .72]) for (const z of [-.28, .28]) box(bench, .1, .4, .1, darkWood, x, .2, z, .02);
  const cushion = new THREE.MeshStandardMaterial({ color: 0x96aa8b, roughness: 1 });
  for (const x of [-.44, .44]) box(bench, .78, .13, .7, cushion, x, .615, 0, .065);
  box(bench, 1.82, .42, .12, darkWood, 0, .75, .35, .04);

  const plant = (x: number, z: number, scale = 1) => {
    const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(scale); scene.add(group);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.26, .19, .46, 20), new THREE.MeshStandardMaterial({ color: 0x92745e, roughness: .95 }));
    pot.position.y = .23; pot.castShadow = true; pot.receiveShadow = true; group.add(pot);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(.245, .245, .02, 20), new THREE.MeshStandardMaterial({ color: 0x322c22, roughness: 1 }));
    soil.position.y = .465; group.add(soil);
    for (let i = 0; i < 9; i++) {
      const angle = i * Math.PI * 2 / 9;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x568358 : 0x416e49, roughness: .92 }));
      leaf.position.set(Math.cos(angle) * .2, .82 + (i % 3) * .09, Math.sin(angle) * .2);
      leaf.scale.set(.65, 2.6, .45); leaf.rotation.z = -Math.cos(angle) * .55; leaf.rotation.x = Math.sin(angle) * .55;
      leaf.castShadow = true; group.add(leaf);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(.012, .018, .45, 8), darkWood);
      stem.position.set(Math.cos(angle) * .06, .68, Math.sin(angle) * .06); group.add(stem);
    }
    return group;
  };
  const plants = [plant(5.5, -4.6, 1.12), plant(-5.5, -4.75, .95)];
  const furnishingsReady = upgradeFurnishings(scene, { shelf, bench, plants });

  // Football gallery on the wall next to the goal, facing into the room.
  const gallery = new THREE.Group(); gallery.position.set(6.055, 0, 3.45); gallery.rotation.y = -Math.PI / 2; scene.add(gallery);
  const frame = new THREE.MeshStandardMaterial({ color: 0x382f27, roughness: .68 });
  const mat = new THREE.MeshStandardMaterial({ color: 0xe7e1ce, roughness: .95 });
  const paths = ['action.webp', 'portrait.webp', 'match.webp'];
  const loader = new THREE.TextureLoader();
  const photoLoads = paths.map((path, index) => {
    const x = (index - 1) * 1.0;
    box(gallery, .85, 1.18, .07, frame, x, 2.15, 0, .015);
    box(gallery, .79, 1.12, .012, mat, x, 2.15, .041);
    return new Promise<void>(resolve => {
      const timeout = window.setTimeout(() => { console.warn('Foto lädt verzögert:', path); resolve(); }, 8000);
      loader.load('/world-assets/fc-brugg/' + path, texture => {
        window.clearTimeout(timeout); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
        const photo = new THREE.Mesh(new THREE.PlaneGeometry(.72, .96), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
        photo.position.set(x, 2.15, .048); gallery.add(photo); resolve();
      }, undefined, () => { window.clearTimeout(timeout); console.warn('Foto konnte nicht geladen werden:', path); resolve(); });
    });
  });
  box(gallery, 2.85, .47, .07, darkWood, 0, 1.24, 0, .025);
  const canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = 340;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#233b2d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#bcd2b2'; ctx.font = '700 46px system-ui'; fitCanvasText(ctx,t('FUSSBALL / FC BRUGG'),85,105,1880);
  ctx.fillStyle = '#f3f1e6'; ctx.font = '600 68px system-ui'; fitCanvasText(ctx,t('Ich spiele mit Leidenschaft Fussball beim FC Brugg.'),85,235,1880);
  const label = new THREE.CanvasTexture(canvas); label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = 8;
  const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.74, .40), new THREE.MeshBasicMaterial({ map: label, toneMapped: false }));
  labelMesh.position.set(0, 1.24, .038); gallery.add(labelMesh);
  const pictureLight = new THREE.PointLight(0xffe7c5, 8, 5, 2); pictureLight.position.set(4.65, 2.8, 3.45); scene.add(pictureLight);


  // A scoreboard above the goal makes the station recognisable from across the room.
  const scoreboard = new THREE.Group(); scoreboard.position.set(6.055, 2.75, 0); scoreboard.rotation.y = -Math.PI / 2; scene.add(scoreboard);
  const scoreboardFrame = new THREE.MeshStandardMaterial({ color: 0x101528, roughness: .55, metalness: .25 });
  box(scoreboard, 3.45, .62, .10, scoreboardFrame, 0, 0, 0, .025);
  const sign = document.createElement('canvas'); sign.width = 1536; sign.height = 256;
  const signCtx = sign.getContext('2d')!; signCtx.fillStyle = '#0b1020'; signCtx.fillRect(0, 0, 1536, 256);
  signCtx.fillStyle = '#ffd23a'; signCtx.fillRect(0, 0, 1536, 15); signCtx.fillRect(0, 241, 1536, 15);
  signCtx.textAlign = 'center'; signCtx.fillStyle = '#fff'; signCtx.font = '900 88px system-ui'; signCtx.fillText('GOOFY AHH PENALTIES', 768, 112, 1430);
  signCtx.fillStyle = '#ffd23a'; signCtx.font = '600 37px system-ui'; signCtx.fillText(t('Entwickelt von Philippe Saxer und Florian Halter'), 768, 190, 1400);
  const signTexture = new THREE.CanvasTexture(sign); signTexture.colorSpace = THREE.SRGBColorSpace; signTexture.anisotropy = 8;
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.34, .51), new THREE.MeshBasicMaterial({ map: signTexture, toneMapped: false }));
  signMesh.position.z = .055; scoreboard.add(signMesh);
  return Promise.all([...photoLoads, furnishingsReady]).then(() => undefined);
}
