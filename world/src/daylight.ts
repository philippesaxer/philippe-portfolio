import * as THREE from 'three';
import { createLandscape } from './landscape';

// Approximate position of the sun for central Europe, from the visitor's own clock.
export function sunPosition(date: Date) {
  const start = new Date(date.getFullYear(), 0, 1);
  const day = (date.getTime() - start.getTime()) / 864e5;
  const winterOffset = Math.max(start.getTimezoneOffset(), new Date(date.getFullYear(), 6, 1).getTimezoneOffset());
  const summerTime = (winterOffset - date.getTimezoneOffset()) / 60;
  const hours = date.getHours() + date.getMinutes() / 60 - summerTime;
  const latitude = (47.4 * Math.PI) / 180,
    declination = ((-23.44 * Math.PI) / 180) * Math.cos((2 * Math.PI * (day + 10)) / 365);
  const hourAngle = ((hours - 12.4) * 15 * Math.PI) / 180;
  const elevation = Math.asin(
    Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
  );
  // Angle from south, positive towards the west.
  const azimuth = Math.atan2(
    Math.sin(hourAngle),
    Math.cos(hourAngle) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude),
  );
  return { elevation: (elevation * 180) / Math.PI, azimuth };
}

// Three shares that always add up to one.
export function dayPhase(elevation: number) {
  const day = THREE.MathUtils.smoothstep(elevation, 0, 9),
    night = 1 - THREE.MathUtils.smoothstep(elevation, -10, -1);
  return { day, night, dusk: 1 - day - night };
}
type Phase = ReturnType<typeof dayPhase>;

// The view outside and the light falling in follow the visitor's time of day.
export class WindowView {
  phase = dayPhase(-90);
  light = new THREE.SpotLight(0x9fbcd6, 9, 9, 0.62, 0.85, 1.6);
  readonly landscape: THREE.Group;
  private uniforms: ReturnType<typeof createLandscape>['uniforms'];
  readonly setDetail: (high: boolean) => void;
  private wait = 0;
  private opening: THREE.Sphere;
  private frustum = new THREE.Frustum();
  private projection = new THREE.Matrix4();

  constructor(origin: THREE.Vector3) {
    const { group, uniforms, setDetail } = createLandscape(origin);
    this.landscape = group;
    this.uniforms = uniforms;
    this.setDetail = setDetail;
    this.opening = new THREE.Sphere(new THREE.Vector3(origin.x, 2, origin.z), 1.75);
    this.update(0, 0, false);
  }

  // The valley only costs time while the window is on screen.
  cull(camera: THREE.PerspectiveCamera) {
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(
      this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    this.landscape.visible = this.frustum.intersectsSphere(this.opening);
  }

  update(dt: number, time: number, animate: boolean) {
    if (animate) this.uniforms.uTime.value = time;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 30;
    const { elevation, azimuth } = sunPosition(new Date()),
      phase = (this.phase = dayPhase(elevation)),
      u = this.uniforms;
    const blend = (target: THREE.Color, night: number, dusk: number, day: number, strength = [1, 1, 1]) => {
      const part = new THREE.Color();
      target.setRGB(0, 0, 0);
      for (const [hex, share] of [
        [night, phase.night * strength[0]],
        [dusk, phase.dusk * strength[1]],
        [day, phase.day * strength[2]],
      ])
        target.add(part.setHex(hex).multiplyScalar(share));
    };
    blend(u.uZenith.value, 0x050b18, 0x33507f, 0x2f6fb8);
    blend(u.uMiddle.value, 0x0e2038, 0xa58aa6, 0x7fb2dc);
    blend(u.uHorizon.value, 0x24405a, 0xf2b07c, 0xcfe1ea);
    blend(u.uLight.value, 0x9db8dc, 0xff9c5c, 0xfff0d6, [0.16, 1.15, 2.3]);
    blend(u.uAmbient.value, 0x2a4266, 0x8a84a8, 0xa9c8e6, [0.55, 0.75, 0.9]);
    blend(u.uGlow.value, 0x000000, 0xff9a50, 0xfff3d8, [0, 1, 0.8]);
    u.uNight.value = phase.night;
    u.uDusk.value = phase.dusk;
    u.uDay.value = phase.day;
    // The window faces south. The sun's path is narrowed a little so that sunsets stay in view.
    const west = azimuth * 0.55,
      height = (Math.max(elevation, -6) * Math.PI) / 180;
    u.uSunDirection.value.set(-Math.sin(west) * Math.cos(height), Math.sin(height), Math.cos(west) * Math.cos(height));
    if (phase.night > 0.6) u.uLightDirection.value.copy(u.uMoonDirection.value);
    else u.uLightDirection.value.copy(u.uSunDirection.value).setY(Math.max(u.uSunDirection.value.y, 0.1)).normalize();
    blend(this.light.color, 0x9fbcd6, 0xffb070, 0xe8f0f6);
    this.light.intensity = 9 * phase.night + 16 * phase.dusk + 30 * phase.day;
  }
}
