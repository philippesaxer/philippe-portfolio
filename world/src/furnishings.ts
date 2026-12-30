import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A woven surface gives the rug detail without thousands of extra meshes.
export function addWovenRug(scene: THREE.Scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#66775d';
  ctx.fillRect(0, 0, 1024, 1024);
  for (const x of [95, 145, 879, 929]) {
    ctx.fillStyle = 'rgba(220,210,177,.20)';
    ctx.fillRect(x, 0, 10, 1024);
  }
  for (const y of [55, 80, 944, 969]) {
    ctx.fillStyle = 'rgba(222,211,181,.22)';
    ctx.fillRect(0, y, 1024, 7);
  }
  let seed = 4721;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let y = 0; y < 1024; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(30,46,33,.15)' : 'rgba(235,221,188,.09)';
    ctx.fillRect(0, y, 1024, 1);
  }
  for (let i = 0; i < 12500; i++) {
    const x = random() * 1024,
      y = random() * 1024;
    ctx.fillStyle = i % 2 ? 'rgba(227,214,183,.10)' : 'rgba(30,46,33,.11)';
    ctx.fillRect(x, y, 2 + random() * 5, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const rug = new THREE.Group();
  rug.position.set(-0.35, 0, 2.5);
  scene.add(rug);
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(3.45, 0.018, 2.9, 3, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x52634e, roughness: 1 }),
  );
  base.position.y = 0.009;
  base.receiveShadow = true;
  rug.add(base);
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(3.41, 2.86),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }),
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.019;
  surface.receiveShadow = true;
  rug.add(surface);
  return rug;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// The leaves move a little, as if the window were open; the pot stays still.
export const plantTime = { value: 0 };
function addSway(material: THREE.Material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.plantTime = plantTime;
    shader.vertexShader =
      'uniform float plantTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      float swayHeight=smoothstep(-.35,1.,position.y);
      float swayPhase=plantTime*.9+modelMatrix[3].x;
      transformed.x+=swayHeight*(sin(swayPhase)*.018+sin(swayPhase*2.7+position.z*5.)*.005);
      transformed.z+=swayHeight*cos(swayPhase*.8+position.x*3.)*.012;`,
      );
  };
}
type Models = { shelf: THREE.Group; bench: THREE.Group; plants: THREE.Group[] };
function fit(source: THREE.Object3D, position: THREE.Vector3, target: THREE.Vector3, rotation = 0) {
  const model = source.clone(true);
  model.rotation.y = rotation;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model),
    size = bounds.getSize(new THREE.Vector3());
  if (size.x <= 0 || size.y <= 0 || size.z <= 0) throw new Error('3D-Modell ohne gültige Masse');
  const scale = Math.min(target.x / size.x, target.y / size.y, target.z / size.z);
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  bounds.setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.set(position.x - center.x, position.y - bounds.min.y, position.z - center.z);
  model.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return { model, scale };
}

function addBooks(scene: THREE.Scene, scale: number) {
  const group = new THREE.Group();
  group.position.set(-5.62, 0, 4.05);
  group.scale.setScalar(scale / (2.43 / 2.0634419918060303));
  scene.add(group);
  const colors = [0x435c4e, 0x936e58, 0x9b8d72, 0x586f72, 0x81564a, 0xb3a07c, 0x4f6152];
  const covers = colors.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
  const paper = new THREE.MeshStandardMaterial({ color: 0xd3c8ae, roughness: 1 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xb29e74, roughness: 0.55, metalness: 0.42 });
  // Merge the many small book parts by material to keep draw calls low on mobile.
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const geom = (
    w: number,
    h: number,
    d: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D,
  ) => {
    const offset = parent === group ? new THREE.Vector3() : parent.position;
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.translate(x + offset.x, y + offset.y, z + offset.z);
    const list = batches.get(material) || [];
    list.push(geometry);
    batches.set(material, list);
  };
  // The heights come from the model's actual shelf surfaces.
  const levels = [0.39, 0.67, 0.96, 1.28, 1.66];
  for (let row = 0; row < levels.length; row++) {
    const count = row === 3 ? 7 : 9;
    for (let i = 0; i < count; i++) {
      const width = 0.085 + (i % 3) * 0.009,
        height = 0.19 + ((i * 3 + row) % 4) * 0.025,
        depth = 0.22 + (i % 2) * 0.025;
      const z = -0.64 + i * 0.125 + (row % 2) * 0.07,
        y = levels[row] * (2.43 / 2.0634419918060303) + 0.005;
      const book = new THREE.Group();
      book.position.set(0.035, y, z);
      const color = covers[(i + row * 2) % covers.length];
      geom(depth, height - 0.012, width - 0.012, paper, 0, height / 2, 0, book);
      for (const edge of [-1, 1])
        geom(depth + 0.012, height, 0.006, color, 0, height / 2, edge * (width / 2 - 0.003), book);
      geom(0.018, height, width, color, depth / 2 + 0.003, height / 2, 0, book);
      for (const band of [0.16, 0.22, 0.78, 0.84])
        geom(0.003, 0.004, width * 0.72, gold, depth / 2 + 0.014, height * band, 0, book);
    }
  }
  // Low stacks make the lowest shelf feel lived in; every book rests on the one below it.
  for (let stack = 0; stack < 2; stack++)
    for (let i = 0; i < 3; i++) {
      const y = 0.11 * (2.43 / 2.0634419918060303) + 0.004 + i * 0.047,
        z = stack === 0 ? -0.37 : 0.35;
      geom(0.27, 0.043, 0.32, covers[(stack * 3 + i + 2) % covers.length], 0.02, y + 0.0215, z, group);
      geom(0.245, 0.028, 0.29, paper, 0.025, y + 0.0215, z, group);
    }
  for (const [material, geometries] of batches) {
    const merged = mergeGeometries(geometries);
    for (const geometry of geometries) geometry.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

// A soft floor contact shadow keeps small, detailed objects visually anchored.
function contactShadow(scene: THREE.Scene, x: number, z: number, w: number, d: number, opacity: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!,
    gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,.55)');
  gradient.addColorStop(0.55, 'rgba(0,0,0,.22)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.003, z);
  scene.add(mesh);
}

// Keep the simple built-in furnishings in place if a model cannot load.
export function upgradeFurnishings(scene: THREE.Scene, fallback: Models): Promise<void> {
  const load = (name: string) => loader.loadAsync('/world-assets/models/' + name + '/' + name + '.gltf');
  const shelfTask = load('wooden_bookshelf_worn').then((gltf) => {
    const { model, scale } = fit(
      gltf.scene,
      new THREE.Vector3(-5.62, 0, 4.05),
      new THREE.Vector3(0.88, 3.0, 2.05),
      -Math.PI / 2,
    );
    scene.add(model);
    addBooks(scene, scale);
    fallback.shelf.visible = false;
    return load('potted_plant_04').then((plant) => {
      const little = fit(plant.scene, new THREE.Vector3(-5.62, 3.0, 4.05), new THREE.Vector3(0.29, 0.33, 0.29), 0.4);
      scene.add(little.model);
    });
  });
  const sofaTask = load('Sofa_01').then((gltf) => {
    const { model } = fit(gltf.scene, new THREE.Vector3(3.55, 0, 5.65), new THREE.Vector3(3.0, 1.7, 1.32), Math.PI);
    model.name = 'room-sofa';
    contactShadow(scene, 3.55, 5.65, 3.1, 1.25, 0.45);
    scene.add(model);
    fallback.bench.visible = false;
  });
  const plantTask = loader.loadAsync('/world-assets/models/floor-plant/floor-plant.glb').then((gltf) => {
    gltf.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) addSway(object.material as THREE.Material);
    });
    const positions = [new THREE.Vector3(5.15, 0, -4.7), new THREE.Vector3(-5.15, 0, -4.75)];
    positions.forEach((position, index) => {
      const { model } = fit(gltf.scene, position, new THREE.Vector3(1.3, 2.45, 1.3), index ? 1.4 : -0.35);
      model.name = 'floor-plant-' + index;
      const plantLight = new THREE.PointLight(0xe1edce, 3.5, 3.5, 2);
      plantLight.position.set(position.x, 2.35, position.z + 0.45);
      scene.add(plantLight);
      contactShadow(scene, position.x, position.z, 1.0, 1.0, 0.55);
      scene.add(model);
      fallback.plants[index].visible = false;
    });
  });
  const tasks = Promise.allSettled([shelfTask, sofaTask, plantTask]).then((results) => {
    for (const result of results)
      if (result.status === 'rejected') console.warn('3D-Dekoration konnte nicht geladen werden:', result.reason);
  });
  // A missing model must never hold the room's loading screen open indefinitely.
  return Promise.race([tasks, new Promise<void>((resolve) => window.setTimeout(resolve, 8000))]);
}
