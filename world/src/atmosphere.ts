import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { StationId } from './data';
import { t } from '../../i18n.js';

// Window opening in the back wall (z = 6.4), left of the project board.
export const windowOpening = { left: -4.55, right: -2.05, bottom: 1.0, top: 3.05 };

function nightSkyTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = 1280;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 1280);
  sky.addColorStop(0, '#050d14'); sky.addColorStop(.45, '#10253a'); sky.addColorStop(.72, '#29455a'); sky.addColorStop(1, '#3c5b62');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 2048, 1280);
  let seed = 9177; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 900; i++) {
    const x = random() * 2048, y = random() * 820, size = random() < .06 ? 2.2 : .6 + random() * 1.1;
    ctx.fillStyle = `rgba(235,245,255,${.25 + random() * .7})`;
    ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
  }
  // Moon with a soft halo.
  const moonX = 1180, moonY = 300;
  const halo = ctx.createRadialGradient(moonX, moonY, 20, moonX, moonY, 260);
  halo.addColorStop(0, 'rgba(230,240,220,.55)'); halo.addColorStop(.25, 'rgba(190,215,205,.16)'); halo.addColorStop(1, 'rgba(120,160,170,0)');
  ctx.fillStyle = halo; ctx.fillRect(moonX - 260, moonY - 260, 520, 520);
  ctx.fillStyle = '#f2f4e6'; ctx.beginPath(); ctx.arc(moonX, moonY, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180,190,170,.35)';
  for (const [dx, dy, r] of [[-18, -12, 13], [16, 10, 9], [-6, 22, 7], [22, -20, 6]]) { ctx.beginPath(); ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2); ctx.fill(); }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}

// Hills with scattered village lights; drawn on a transparent layer for parallax.
function hillsTexture(far: boolean) {
  const canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  let seed = far ? 311 : 7741; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = far ? '#1b3141' : '#0d1a1c';
  ctx.beginPath(); ctx.moveTo(0, 512);
  const points: [number, number][] = [];
  for (let x = 0; x <= 2048; x += 32) {
    const y = (far ? 230 : 300) + Math.sin(x * (far ? .0021 : .0034) + (far ? 1.3 : .2)) * (far ? 90 : 60) + Math.sin(x * .011) * 14 + random() * 6;
    points.push([x, y]); ctx.lineTo(x, y);
  }
  ctx.lineTo(2048, 512); ctx.closePath(); ctx.fill();
  if (!far) {
    for (let i = 0; i < 70; i++) {
      const [x, y] = points[Math.floor(random() * points.length)];
      const ly = y + 30 + random() * 160;
      ctx.fillStyle = random() > .3 ? `rgba(255,214,140,${.55 + random() * .45})` : 'rgba(210,235,255,.7)';
      ctx.fillRect(x + random() * 30, ly, 3 + random() * 3, 3 + random() * 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}

export function addWindow(parent: THREE.Object3D, wall: THREE.Material) {
  const { left, right, bottom, top } = windowOpening;
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, shadows = true) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z);
    mesh.castShadow = shadows; mesh.receiveShadow = shadows; parent.add(mesh); return mesh;
  };
  // The back wall is built from four pieces around the opening.
  const wallZ = 6.4, depth = .2;
  add(new THREE.BoxGeometry(left + 6.2, 5, depth), wall, (-6.2 + left) / 2, 2.5, wallZ);
  add(new THREE.BoxGeometry(6.2 - right, 5, depth), wall, (right + 6.2) / 2, 2.5, wallZ);
  add(new THREE.BoxGeometry(right - left, bottom, depth), wall, (left + right) / 2, bottom / 2, wallZ);
  add(new THREE.BoxGeometry(right - left, 5 - top, depth), wall, (left + right) / 2, (top + 5) / 2, wallZ);

  // The view outside: sky and two hill layers at different depths.
  const backdrop = (map: THREE.Texture, w: number, h: number, x: number, y: number, z: number, transparent: boolean) => {
    const material = new THREE.MeshBasicMaterial({ map, transparent, fog: false, toneMapped: false, depthWrite: !transparent });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z); mesh.rotation.y = Math.PI; parent.add(mesh); return mesh;
  };
  const centerX = (left + right) / 2;
  backdrop(nightSkyTexture(), 16, 10, centerX, 3.2, 11.5, false);
  backdrop(hillsTexture(true), 16, 4, centerX + .6, .55, 10.4, true);
  backdrop(hillsTexture(false), 14, 3.5, centerX - .3, .2, 9.1, true);

  // Frame, mullions, sill and a faint glass reflection.
  const frame = new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: .62 });
  const width = right - left, height = top - bottom, frameZ = 6.31, t = .085;
  add(new RoundedBoxGeometry(width + .14, t, .1, 2, .02), frame, centerX, top + t / 2 - .02, frameZ);
  add(new RoundedBoxGeometry(width + .14, t, .1, 2, .02), frame, centerX, bottom - t / 2 + .02, frameZ);
  for (const x of [left - .03, right + .03]) add(new RoundedBoxGeometry(t, height + .1, .1, 2, .02), frame, x, bottom + height / 2, frameZ);
  add(new THREE.BoxGeometry(.045, height, .05), frame, centerX, bottom + height / 2, 6.4);
  add(new THREE.BoxGeometry(width, .045, .05), frame, centerX, bottom + height * .62, 6.4);
  add(new RoundedBoxGeometry(width + .42, .06, .26, 2, .02), new THREE.MeshStandardMaterial({ color: 0x8a6c50, roughness: .7 }), centerX, bottom - .05, 6.22);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xa9c3c8, roughness: .04, metalness: 0, transparent: true, opacity: .1, envMapIntensity: 2.2, depthWrite: false });
  add(new THREE.PlaneGeometry(width, height), glass, centerX, bottom + height / 2, 6.38, false).rotation.y = Math.PI;
  // Invisible blocker: the warm key light must not shine through the window at night.
  const blocker = add(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), centerX, bottom + height / 2, 6.45);
  blocker.receiveShadow = false;

  // A small plant on the sill and a soft, cool moonlight spilling in.
  const pot = add(new THREE.CylinderGeometry(.09, .07, .16, 16), new THREE.MeshStandardMaterial({ color: 0xc8b69a, roughness: .9 }), left + .45, bottom + .06, 6.2);
  pot.castShadow = true;
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x5d8a5c, roughness: .9 });
  for (let i = 0; i < 7; i++) {
    const angle = i / 7 * Math.PI * 2;
    const leaf = add(new THREE.SphereGeometry(.045, 10, 8), leafMaterial, left + .45 + Math.cos(angle) * .05, bottom + .2 + (i % 3) * .03, 6.2 + Math.sin(angle) * .05);
    leaf.scale.set(.7, 1.8, .5); leaf.rotation.z = -Math.cos(angle) * .5; leaf.rotation.x = Math.sin(angle) * .5;
  }
  const moon = new THREE.SpotLight(0x9fbcd6, 9, 9, .62, .85, 1.6);
  moon.position.set(centerX, top + .4, 7.6); moon.target.position.set(centerX + .8, 0, 3.6);
  parent.add(moon, moon.target);
}

// Ceiling beams and a pendant lamp above the desk make the upper half of the room read.
export function addCeiling(parent: THREE.Object3D) {
  const beam = new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: .78 });
  for (const z of [-4.4, -1.5, 1.5, 4.4]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(12.2, .22, .26), beam);
    mesh.position.set(0, 4.89, z); mesh.receiveShadow = true; parent.add(mesh);
  }
  const metal = new THREE.MeshStandardMaterial({ color: 0x1f2b24, roughness: .45, metalness: .55 });
  const pendant = new THREE.Group(); pendant.position.set(0, 3.55, -4.2); parent.add(pendant);
  // Cord runs up to the ceiling (y = 5.0) and ends in a small canopy.
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1.3, 6), metal); cord.position.y = .8; pendant.add(cord);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .04, 20), metal); canopy.position.y = 1.43; pendant.add(canopy);
  const shadeGeometry = new THREE.CylinderGeometry(.09, .34, .3, 32, 1, true);
  const shade = new THREE.Mesh(shadeGeometry, new THREE.MeshStandardMaterial({ color: 0x24392b, roughness: .5, metalness: .35, side: THREE.DoubleSide }));
  shade.castShadow = true; pendant.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.075, 20, 14), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 2.2 }));
  bulb.position.y = -.1; pendant.add(bulb);
  const light = new THREE.PointLight(0xffd6a3, 6, 4.2, 2); light.position.y = -.18; pendant.add(light);
}

// Floating markers with name labels show where something can be opened; the nearest one lights up.
const markers: Record<StationId, { position: [number, number, number]; name: string }> = {
  desk: { position: [-.25, 2.72, -4.95], name: 'Portfolio' },
  football: { position: [4.85, 3.3, 0], name: 'Goofy Ahh Penalties' },
  beats: { position: [-4.8, 1.98, 0], name: 'Beat-Studio' },
  board: { position: [0, 3.15, 5.95], name: 'Whiteboard' },
  sofa: { position: [3.55, 2.05, 5.6], name: 'Couch' }
};
function labelSprite(text: string) {
  const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d')!;
  const font = '600 56px Inter, ui-sans-serif, system-ui, sans-serif';
  ctx.font = font; const width = Math.ceil(ctx.measureText(text).width) + 96, height = 104;
  canvas.width = width; canvas.height = height;
  ctx.fillStyle = 'rgba(17,38,29,.88)'; ctx.strokeStyle = 'rgba(200,240,180,.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(2, 2, width - 4, height - 4, (height - 4) / 2); ctx.fill(); ctx.stroke();
  ctx.font = font; ctx.fillStyle = '#eef6e8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 2);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  // Labels draw on top so open doors or furniture never cut them off.
  const material = new THREE.SpriteMaterial({ map, transparent: true, opacity: .6, depthWrite: false, depthTest: false, toneMapped: false });
  const sprite = new THREE.Sprite(material); sprite.renderOrder = 10; const scale = .23;
  sprite.scale.set(scale * width / height, scale, 1);
  return { sprite, material };
}
export class InteractionMarkers {
  private items = new Map<StationId, { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial; label: THREE.Sprite; labelMaterial: THREE.SpriteMaterial; baseScale: THREE.Vector3; glow: number }>();
  constructor(parent: THREE.Object3D) {
    const geometry = new THREE.OctahedronGeometry(.06, 0);
    for (const [id, { position: [x, y, z], name }] of Object.entries(markers) as [StationId, typeof markers[StationId]][]) {
      const material = new THREE.MeshBasicMaterial({ color: 0xc8f0b4, transparent: true, opacity: .35, depthWrite: false, toneMapped: false });
      const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.scale.y = 1.6; parent.add(mesh);
      const { sprite, material: labelMaterial } = labelSprite(t(name));
      sprite.position.set(x, y + .24, z); parent.add(sprite);
      this.items.set(id, { mesh, material, label: sprite, labelMaterial, baseScale: sprite.scale.clone(), glow: 0 });
    }
  }
  update(dt: number, time: number, nearest: StationId | null, visible: boolean, animate: boolean) {
    let index = 0;
    for (const [id, item] of this.items) {
      const [, y] = markers[id].position;
      item.glow = THREE.MathUtils.damp(item.glow, id === nearest ? 1 : 0, 8, dt);
      const bob = animate ? Math.sin(time * 1.8 + index) * .035 : 0;
      item.mesh.visible = item.label.visible = visible;
      item.mesh.position.y = y + bob; item.label.position.y = y + .24 + bob;
      if (animate) item.mesh.rotation.y = time * .9 + index;
      item.material.opacity = .3 + item.glow * .7;
      item.mesh.scale.setScalar(1 + item.glow * .3); item.mesh.scale.y *= 1.6;
      item.labelMaterial.opacity = .6 + item.glow * .4;
      item.label.scale.copy(item.baseScale).multiplyScalar(1 + item.glow * .12);
      index++;
    }
  }
}

// Acoustic panels and a small neon sign make the beat corner read as a studio.
// Built facing +z in room units; the room and the beat page place it on their own walls.
export function createAcousticWall() {
  const group = new THREE.Group();
  const fabricA = new THREE.MeshStandardMaterial({ color: 0x1d2b24, roughness: 1 });
  const fabricB = new THREE.MeshStandardMaterial({ color: 0x34503f, roughness: 1 });
  let index = 0;
  for (const y of [1.98, 2.6]) for (const x of [-1.38, -.46, .46, 1.38]) {
    const panel = new THREE.Mesh(new RoundedBoxGeometry(.84, .56, .07, 3, .03), (index++ + (y > 2 ? 1 : 0)) % 2 ? fabricA : fabricB);
    panel.position.set(x, y, 0); panel.receiveShadow = true; group.add(panel);
  }
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '600 150px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,190,110,.95)'; ctx.shadowBlur = 38; ctx.fillStyle = '#ffd9a1';
  for (let i = 0; i < 3; i++) ctx.fillText('beats', 512, 132);
  ctx.shadowBlur = 0; ctx.fillStyle = '#fff4df'; ctx.fillText('beats', 512, 132);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .45), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }));
  sign.position.set(0, 3.05, .05); group.add(sign);
  return group;
}
export function addBeatCorner(parent: THREE.Object3D) {
  const wall = createAcousticWall(); wall.position.x = -6.07; wall.rotation.y = Math.PI / 2; parent.add(wall);
}

// A floor lamp warms the dark corner beside the sofa.
export const floorLampPosition = { x: 5.6, z: 5.85 };
export function addFloorLamp(parent: THREE.Object3D) {
  const lamp = new THREE.Group(); lamp.position.set(floorLampPosition.x, 0, floorLampPosition.z); parent.add(lamp);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb39a6c, roughness: .35, metalness: .7 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.2, .23, .04, 32), brass); base.position.y = .02; base.castShadow = true; lamp.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1.62, 10), brass); pole.position.y = .83; pole.castShadow = true; lamp.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.17, .27, .34, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: .9, side: THREE.DoubleSide, emissive: 0xffc98a, emissiveIntensity: .55 }));
  shade.position.y = 1.76; shade.castShadow = true; lamp.add(shade);
  const light = new THREE.PointLight(0xffc98a, 7, 5.5, 2); light.position.y = 1.7; lamp.add(light);
}
