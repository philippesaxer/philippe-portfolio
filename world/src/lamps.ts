import * as THREE from 'three';

export interface LampParts {
  light: THREE.Light;
  glow: THREE.MeshStandardMaterial;
}
interface Lamp extends LampParts {
  position: THREE.Vector3;
  range: number;
  on: boolean;
  level: number;
  intensity: number;
  emissive: number;
}

// Lamps that can be switched while looking at them. Lights fade to zero but stay in the scene,
// so switching never recompiles the shaders.
export class RoomLamps {
  private lamps: Lamp[] = [];
  private forward = new THREE.Vector3();
  private toLamp = new THREE.Vector3();

  add(parts: LampParts, position: THREE.Vector3, range: number) {
    this.lamps.push({
      ...parts,
      position,
      range,
      on: true,
      level: 1,
      intensity: parts.light.intensity,
      emissive: parts.glow.emissiveIntensity,
    });
  }
  // The lamp under the crosshair, or -1.
  aimedAt(camera: THREE.Camera) {
    camera.getWorldDirection(this.forward);
    let best = -1,
      bestAngle = 0.16;
    this.lamps.forEach((lamp, index) => {
      this.toLamp.subVectors(lamp.position, camera.position);
      if (this.toLamp.length() > lamp.range) return;
      const angle = this.forward.angleTo(this.toLamp);
      if (angle < bestAngle) {
        best = index;
        bestAngle = angle;
      }
    });
    return best;
  }
  isOn(index: number) {
    return this.lamps[index].on;
  }
  toggle(index: number) {
    this.lamps[index].on = !this.lamps[index].on;
  }
  // Share of lamps that are lit, used to dim the room as a whole.
  update(dt: number, animate: boolean) {
    let sum = 0;
    for (const lamp of this.lamps) {
      const target = lamp.on ? 1 : 0;
      lamp.level = animate ? THREE.MathUtils.damp(lamp.level, target, 9, dt) : target;
      lamp.light.intensity = lamp.intensity * lamp.level;
      lamp.glow.emissiveIntensity = lamp.emissive * lamp.level;
      sum += lamp.level;
    }
    return sum / (this.lamps.length || 1);
  }
}
