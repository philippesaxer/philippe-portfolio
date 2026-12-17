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

  // A stadium-style game poster keeps the goal as a landmark for the external game.
  const gallery = new THREE.Group(); gallery.position.set(6.055, 0, 3.45); gallery.rotation.y = -Math.PI / 2; scene.add(gallery);
  const frame = new THREE.MeshStandardMaterial({ color: 0x101528, roughness: .55, metalness: .25 });
  box(gallery, 2.95, 2.1, .10, frame, 0, 2.03, 0, .035);
  const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 1120;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, 1600, 1120);
  ctx.fillStyle = '#17284a'; ctx.beginPath(); ctx.moveTo(0, 780); ctx.lineTo(1600, 530); ctx.lineTo(1600, 1120); ctx.lineTo(0, 1120); ctx.fill();
  ctx.fillStyle = '#ffd23a'; ctx.fillRect(0, 0, 1600, 30); ctx.fillRect(0, 1090, 1600, 30);
  ctx.fillStyle = '#ffd23a'; ctx.font = '800 62px system-ui'; ctx.fillText('GOOFY AHH', 90, 145);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 175px system-ui'; fitCanvasText(ctx, 'PENALTIES', 80, 335, 1440);
  ctx.fillStyle = '#b9c9e9'; ctx.font = '600 45px system-ui'; fitCanvasText(ctx, t('Entwickelt von Philippe Saxer und Florian Halter'), 90, 425, 1420);
  // A playful ball, inspired by the game's expressive mascot.
  ctx.save(); ctx.translate(1250, 720); ctx.rotate(.15);
  ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#0b1020'; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.arc(0, 0, 210, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(-67, -40, 54, 68, 0, 0, Math.PI * 2); ctx.ellipse(68, -40, 54, 68, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0b1020'; ctx.beginPath(); ctx.arc(-55, -30, 21, 0, Math.PI * 2); ctx.arc(55, -30, 21, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 20, 100, .2, Math.PI - .2); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#ffd23a'; ctx.fillRect(90, 760, 650, 155);
  ctx.fillStyle = '#0b1020'; ctx.font = '900 68px system-ui'; fitCanvasText(ctx, t('JETZT SPIELEN') + '  ↗', 130, 860, 570);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.83, 1.98), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  poster.position.set(0, 2.03, .055); gallery.add(poster);

  // A scoreboard above the goal makes the station recognisable from across the room.
  const scoreboard = new THREE.Group(); scoreboard.position.set(6.055, 2.75, 0); scoreboard.rotation.y = -Math.PI / 2; scene.add(scoreboard);
  box(scoreboard, 3.45, .62, .10, frame, 0, 0, 0, .025);
  const sign = document.createElement('canvas'); sign.width = 1536; sign.height = 256;
  const signCtx = sign.getContext('2d')!; signCtx.fillStyle = '#0b1020'; signCtx.fillRect(0, 0, 1536, 256);
  signCtx.fillStyle = '#ffd23a'; signCtx.fillRect(0, 0, 1536, 15); signCtx.fillRect(0, 241, 1536, 15);
  signCtx.textAlign = 'center'; signCtx.fillStyle = '#fff'; signCtx.font = '900 103px system-ui'; signCtx.fillText('GOOFY AHH PENALTIES', 768, 156, 1430);
  const signTexture = new THREE.CanvasTexture(sign); signTexture.colorSpace = THREE.SRGBColorSpace; signTexture.anisotropy = 8;
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.34, .51), new THREE.MeshBasicMaterial({ map: signTexture, toneMapped: false }));
  signMesh.position.z = .055; scoreboard.add(signMesh);
  const pictureLight = new THREE.PointLight(0xffd23a, 7, 5, 2); pictureLight.position.set(4.65, 2.8, 3.45); scene.add(pictureLight);

  return furnishingsReady.then(() => undefined);
}
