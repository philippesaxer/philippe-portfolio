import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { StationId } from './data';
import type { LampParts } from './lamps';
import { WindowView } from './daylight';
import { t } from '../../i18n.js';

// Window opening in the back wall (z = 6.4), left of the project board.
export const windowOpening = { left: -4.55, right: -2.05, bottom: 1.0, top: 3.05 };

export function addWindow(parent: THREE.Object3D, wall: THREE.Material) {
  const { left, right, bottom, top } = windowOpening;
  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    shadows = true,
  ) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    parent.add(mesh);
    return mesh;
  };
  // The back wall is built from four pieces around the opening.
  const wallZ = 6.4,
    depth = 0.2;
  add(new THREE.BoxGeometry(left + 6.2, 5, depth), wall, (-6.2 + left) / 2, 2.5, wallZ);
  add(new THREE.BoxGeometry(6.2 - right, 5, depth), wall, (right + 6.2) / 2, 2.5, wallZ);
  add(new THREE.BoxGeometry(right - left, bottom, depth), wall, (left + right) / 2, bottom / 2, wallZ);
  add(new THREE.BoxGeometry(right - left, 5 - top, depth), wall, (left + right) / 2, (top + 5) / 2, wallZ);

  // The valley outside starts at the outer face of the wall.
  const centerX = (left + right) / 2,
    view = new WindowView(new THREE.Vector3(centerX, 0, 6.5));
  parent.add(view.landscape);

  // Frame, mullions, sill and a faint glass reflection.
  const frame = new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: 0.62 });
  const width = right - left,
    height = top - bottom,
    frameZ = 6.31,
    t = 0.085;
  add(new RoundedBoxGeometry(width + 0.14, t, 0.1, 2, 0.02), frame, centerX, top + t / 2 - 0.02, frameZ);
  add(new RoundedBoxGeometry(width + 0.14, t, 0.1, 2, 0.02), frame, centerX, bottom - t / 2 + 0.02, frameZ);
  for (const x of [left - 0.03, right + 0.03])
    add(new RoundedBoxGeometry(t, height + 0.1, 0.1, 2, 0.02), frame, x, bottom + height / 2, frameZ);
  add(new THREE.BoxGeometry(0.045, height, 0.05), frame, centerX, bottom + height / 2, 6.4);
  add(new THREE.BoxGeometry(width, 0.045, 0.05), frame, centerX, bottom + height * 0.62, 6.4);
  add(
    new RoundedBoxGeometry(width + 0.42, 0.06, 0.26, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x8a6c50, roughness: 0.7 }),
    centerX,
    bottom - 0.05,
    6.22,
  );
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xa9c3c8,
    roughness: 0.34,
    metalness: 0,
    transparent: true,
    opacity: 0.1,
    envMapIntensity: 2.2,
    specularIntensity: 0.12,
    depthWrite: false,
  });
  add(new THREE.PlaneGeometry(width, height), glass, centerX, bottom + height / 2, 6.38, false).rotation.y = Math.PI;
  // Invisible blocker: the warm key light must not shine through the window.
  const blocker = add(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }),
    centerX,
    bottom + height / 2,
    6.45,
  );
  blocker.receiveShadow = false;

  // A small plant on the sill and soft moonlight or daylight spilling in.
  const pot = add(
    new THREE.CylinderGeometry(0.09, 0.07, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0xc8b69a, roughness: 0.9 }),
    left + 0.45,
    bottom + 0.06,
    6.2,
  );
  pot.castShadow = true;
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x5d8a5c, roughness: 0.9 });
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const leaf = add(
      new THREE.SphereGeometry(0.045, 10, 8),
      leafMaterial,
      left + 0.45 + Math.cos(angle) * 0.05,
      bottom + 0.2 + (i % 3) * 0.03,
      6.2 + Math.sin(angle) * 0.05,
    );
    leaf.scale.set(0.7, 1.8, 0.5);
    leaf.rotation.z = -Math.cos(angle) * 0.5;
    leaf.rotation.x = Math.sin(angle) * 0.5;
  }
  view.light.position.set(centerX, top + 0.4, 7.6);
  view.light.target.position.set(centerX + 0.8, 0, 3.6);
  parent.add(view.light, view.light.target);
  return view;
}

// Ceiling beams and a pendant lamp above the desk make the upper half of the room read.
export function addCeiling(parent: THREE.Object3D): LampParts {
  const beam = new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.78 });
  for (const z of [-4.4, -1.5, 1.5, 4.4]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 0.26), beam);
    mesh.position.set(0, 4.89, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  const metal = new THREE.MeshStandardMaterial({ color: 0x1f2b24, roughness: 0.45, metalness: 0.55 });
  const pendant = new THREE.Group();
  pendant.position.set(0, 3.55, -4.2);
  parent.add(pendant);
  // Cord runs up to the ceiling (y = 5.0) and ends in a small canopy.
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3, 6), metal);
  cord.position.y = 0.8;
  pendant.add(cord);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 20), metal);
  canopy.position.y = 1.43;
  pendant.add(canopy);
  const shadeGeometry = new THREE.CylinderGeometry(0.09, 0.34, 0.3, 32, 1, true);
  const shade = new THREE.Mesh(
    shadeGeometry,
    new THREE.MeshStandardMaterial({ color: 0x24392b, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }),
  );
  shade.castShadow = true;
  pendant.add(shade);
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 2.2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), glow);
  bulb.position.y = -0.1;
  pendant.add(bulb);
  const light = new THREE.PointLight(0xffd6a3, 6, 4.2, 2);
  light.position.y = -0.18;
  pendant.add(light);
  return { light, glow };
}

// Floating markers with name labels show where something can be opened; the nearest one lights up.
const markers: Partial<Record<StationId, { position: [number, number, number]; name: string }>> = {
  desk: { position: [-0.25, 2.72, -4.95], name: 'Portfolio' },
  football: { position: [4.85, 3.3, 0], name: 'Fussball' },
  beats: { position: [-4.8, 1.98, 0], name: 'Beat-Studio' },
  board: { position: [0, 3.15, 5.95], name: 'Whiteboard' },
};
function labelSprite(text: string) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const font = '600 56px Inter, ui-sans-serif, system-ui, sans-serif';
  ctx.font = font;
  const width = Math.ceil(ctx.measureText(text).width) + 96,
    height = 104;
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = 'rgba(17,38,29,.88)';
  ctx.strokeStyle = 'rgba(200,240,180,.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(2, 2, width - 4, height - 4, (height - 4) / 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = font;
  ctx.fillStyle = '#eef6e8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 2);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  // Labels draw on top so open doors or furniture never cut them off.
  const material = new THREE.SpriteMaterial({
    map,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 10;
  const scale = 0.23;
  sprite.scale.set((scale * width) / height, scale, 1);
  return { sprite, material };
}
export class InteractionMarkers {
  private items = new Map<
    StationId,
    {
      mesh: THREE.Mesh;
      material: THREE.MeshBasicMaterial;
      label: THREE.Sprite;
      labelMaterial: THREE.SpriteMaterial;
      baseScale: THREE.Vector3;
      glow: number;
    }
  >();
  constructor(parent: THREE.Object3D) {
    const geometry = new THREE.OctahedronGeometry(0.06, 0);
    for (const [
      id,
      {
        position: [x, y, z],
        name,
      },
    ] of Object.entries(markers) as [StationId, { position: [number, number, number]; name: string }][]) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xc8f0b4,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.scale.y = 1.6;
      parent.add(mesh);
      const { sprite, material: labelMaterial } = labelSprite(t(name));
      sprite.position.set(x, y + 0.24, z);
      parent.add(sprite);
      this.items.set(id, { mesh, material, label: sprite, labelMaterial, baseScale: sprite.scale.clone(), glow: 0 });
    }
  }
  update(dt: number, time: number, nearest: StationId | null, visible: boolean, animate: boolean) {
    let index = 0;
    for (const [id, item] of this.items) {
      const [, y] = markers[id]!.position;
      item.glow = THREE.MathUtils.damp(item.glow, id === nearest ? 1 : 0, 8, dt);
      const bob = animate ? Math.sin(time * 1.8 + index) * 0.035 : 0;
      item.mesh.visible = item.label.visible = visible;
      item.mesh.position.y = y + bob;
      item.label.position.y = y + 0.24 + bob;
      if (animate) item.mesh.rotation.y = time * 0.9 + index;
      item.material.opacity = 0.3 + item.glow * 0.7;
      item.mesh.scale.setScalar(1 + item.glow * 0.3);
      item.mesh.scale.y *= 1.6;
      item.labelMaterial.opacity = 0.6 + item.glow * 0.4;
      item.label.scale.copy(item.baseScale).multiplyScalar(1 + item.glow * 0.12);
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
  for (const y of [1.98, 2.6])
    for (const x of [-1.38, -0.46, 0.46, 1.38]) {
      const panel = new THREE.Mesh(
        new RoundedBoxGeometry(0.84, 0.56, 0.07, 3, 0.03),
        (index++ + (y > 2 ? 1 : 0)) % 2 ? fabricA : fabricB,
      );
      panel.position.set(x, y, 0);
      panel.receiveShadow = true;
      group.add(panel);
    }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '600 150px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,190,110,.95)';
  ctx.shadowBlur = 38;
  ctx.fillStyle = '#ffd9a1';
  for (let i = 0; i < 3; i++) ctx.fillText('beats', 512, 132);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff4df';
  ctx.fillText('beats', 512, 132);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.45),
    new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }),
  );
  sign.name = 'beats-neon';
  sign.position.set(0, 3.05, 0.05);
  group.add(sign);
  return group;
}
export function addBeatCorner(parent: THREE.Object3D) {
  const wall = createAcousticWall();
  wall.position.x = -6.07;
  wall.rotation.y = Math.PI / 2;
  parent.add(wall);
  return (wall.getObjectByName('beats-neon') as THREE.Mesh).material as THREE.MeshBasicMaterial;
}

// A floor lamp warms the dark corner beside the sofa.
export const floorLampPosition = { x: 5.6, z: 5.85 };
export function addFloorLamp(parent: THREE.Object3D): LampParts {
  const lamp = new THREE.Group();
  lamp.position.set(floorLampPosition.x, 0, floorLampPosition.z);
  parent.add(lamp);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb39a6c, roughness: 0.35, metalness: 0.7 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.04, 32), brass);
  base.position.y = 0.02;
  base.castShadow = true;
  lamp.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.62, 10), brass);
  pole.position.y = 0.83;
  pole.castShadow = true;
  lamp.add(pole);
  const glow = new THREE.MeshStandardMaterial({
    color: 0xe9dcc0,
    roughness: 0.9,
    side: THREE.DoubleSide,
    emissive: 0xffc98a,
    emissiveIntensity: 0.55,
  });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, 0.34, 32, 1, true), glow);
  shade.position.y = 1.76;
  shade.castShadow = true;
  lamp.add(shade);
  const light = new THREE.PointLight(0xffc98a, 7, 5.5, 2);
  light.position.y = 1.7;
  lamp.add(light);
  return { light, glow };
}
