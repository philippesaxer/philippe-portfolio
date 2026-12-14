import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import type { Room } from './room';

// Leave an entry empty to keep the built-in model. Paths are relative to public/.
export const modelUrls: { room: string; desk: string; keeper: string } = {
  room: '',
  desk: '',
  keeper: ''
};

function fitToBounds(object: THREE.Object3D, target: THREE.Vector3) {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  if (bounds.isEmpty()) throw new Error('Das Modell enthält keine sichtbare Geometrie.');
  const size = bounds.getSize(new THREE.Vector3());
  const ratios = [size.x > .001 ? target.x / size.x : Infinity,
    size.y > .001 ? target.y / size.y : Infinity,
    size.z > .001 ? target.z / size.z : Infinity];
  const factor = Math.min(...ratios);
  if (!Number.isFinite(factor) || factor <= 0) throw new Error('Das Modell hat keine gültige Grösse.');
  object.scale.multiplyScalar(factor);
  object.updateMatrixWorld(true);
  bounds.setFromObject(object);
  const center = bounds.getCenter(new THREE.Vector3());
  object.position.x -= center.x; object.position.y -= bounds.min.y; object.position.z -= center.z;
  object.updateMatrixWorld(true);
}

export async function loadWorldModels(room: Room, progress: (value: number) => void) {
  const entries = Object.entries(modelUrls).filter(([,url]) => !!url);
  if (!entries.length) { progress(1); return; }
  const manager = new THREE.LoadingManager();
  manager.onStart = () => progress(0);
  manager.onProgress = (_url, loaded, total) => progress(total ? loaded / total : 0);
  const draco = new DRACOLoader(manager);
  draco.setDecoderPath('/decoders/draco/');
  const ktx2 = new KTX2Loader(manager);
  ktx2.setTranscoderPath('/decoders/basis/').detectSupport(room.renderer);
  const loader = new GLTFLoader(manager).setDRACOLoader(draco).setKTX2Loader(ktx2);
  try {
    await Promise.all(entries.map(async ([kind,url]) => {
      try {
        const gltf = await loader.loadAsync(url);
        const model = gltf.scene;
        model.traverse(object => {
          if (object instanceof THREE.Mesh) { object.castShadow = true; object.receiveShadow = true; }
        });
        if (kind === 'room') {
          fitToBounds(model,new THREE.Vector3(13.8,5,12.8));
          room.scene.add(model); room.roomShell.visible = false;
        } else if (kind === 'desk') {
          fitToBounds(model,new THREE.Vector3(4.5,1.8,2.8));
          model.position.z -= 4.25;
          room.scene.add(model); room.desk.visible = false;
        } else if (kind === 'keeper') {
          fitToBounds(model,new THREE.Vector3(1.2,1.75,1.4));
          room.football.keeper.clear(); room.football.keeper.add(model);
        }
      } catch (error) {
        console.warn('3D-Modell konnte nicht geladen werden; die eingebaute Version bleibt aktiv:', url, error);
      }
    }));
  } finally {
    draco.dispose(); ktx2.dispose(); progress(1);
  }
}
