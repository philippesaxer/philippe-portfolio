import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Building blocks shared by all 3D scenes of this site.

// Repeatable random numbers, so that generated textures and layouts look the same on every visit.
export function randomFrom(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

export function enableShadows(object: THREE.Object3D) {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function addMesh<G extends THREE.BufferGeometry, M extends THREE.Material>(
  parent: THREE.Object3D,
  geometry: G,
  material: M,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addBox(
  parent: THREE.Object3D,
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  radius = 0,
) {
  const geometry = radius
    ? new RoundedBoxGeometry(width, height, depth, 3, radius)
    : new THREE.BoxGeometry(width, height, depth);
  return addMesh(parent, geometry, material, x, y, z);
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d')! };
}

export function canvasTexture(canvas: HTMLCanvasElement, anisotropy = 8) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

// Scales a loaded model into the target size and stands it on `floor`. Returns the applied scale.
export function fitModel(model: THREE.Object3D, target: THREE.Vector3, floor: THREE.Vector3) {
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = Math.min(target.x / size.x, target.y / size.y, target.z / size.z);
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('3D-Modell ohne gültige Masse');
  model.scale.multiplyScalar(scale);
  model.updateMatrixWorld(true);
  bounds.setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.set(floor.x - center.x, floor.y - bounds.min.y, floor.z - center.z);
  enableShadows(model);
  return scale;
}
