import * as THREE from 'three';
import { windowOpening } from './atmosphere';

type Collides = (x: number, z: number) => boolean;
const ballRadius = 0.13;
export const isOnRug = (x: number, z: number) => Math.abs(x + 0.35) < 1.72 && Math.abs(z - 2.5) < 1.45;
const chairRest = 0.42;
// Shooting stars fly high above the valley, well behind the window.
const skyScale = 22;

// Small things that keep the room alive: a ball to kick, a real clock, coffee steam and the night sky.
export class RoomLife {
  private ball = new THREE.Group();
  private ballVelocity = new THREE.Vector3();
  private kickPause = 0;
  private hands: { hour: THREE.Object3D; minute: THREE.Object3D; second: THREE.Object3D };
  private steam: { sprite: THREE.Sprite; phase: number }[] = [];
  private meteor: THREE.Mesh;
  private nextMeteor = 5;
  private meteorTime = 1;
  private chairSpin = 0;

  constructor(
    private scene: THREE.Scene,
    cup: THREE.Vector3,
  ) {
    this.ball.name = 'floor-ball';
    this.ball.position.set(2.9, ballRadius, 1.9);
    scene.add(this.ball);
    this.hands = this.addClock();
    this.addSteam(cup);
    this.meteor = this.addSky();
  }

  // The locker's ball model is shared, so the second ball costs no extra download.
  setBallModel(model: THREE.Object3D) {
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model),
      size = bounds.getSize(new THREE.Vector3());
    const scale = (ballRadius * 2) / Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(scale)) return;
    const center = bounds.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    holder.scale.setScalar(scale);
    model.position.sub(center);
    holder.add(model);
    model.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    this.ball.add(holder);
  }

  // Returns true when the ball was kicked in this frame.
  updateBall(dt: number, x: number, z: number, speedX: number, speedZ: number, height: number, collides: Collides) {
    if (!this.ball.children.length) return false;
    const p = this.ball.position,
      v = this.ballVelocity;
    let kicked = false;
    this.kickPause = Math.max(0, this.kickPause - dt);
    const dx = p.x - x,
      dz = p.z - z,
      distance = Math.hypot(dx, dz),
      speed = Math.hypot(speedX, speedZ);
    if (distance < 0.48 && height < 0.25 && speed > 0.4 && this.kickPause === 0 && dx * speedX + dz * speedZ > 0) {
      // Mostly where the visitor is heading, a little towards the side that was hit.
      const nx = (speedX / speed) * 0.75 + (dx / (distance || 1)) * 0.25,
        nz = (speedZ / speed) * 0.75 + (dz / (distance || 1)) * 0.25;
      const length = Math.hypot(nx, nz) || 1,
        power = speed * 1.7 + 0.5;
      v.set((nx / length) * power, speed > 3 ? 1.9 : 0.7, (nz / length) * power);
      this.kickPause = 0.25;
      kicked = true;
    }
    if (v.lengthSq() < 0.0004) {
      v.set(0, 0, 0);
      return kicked;
    }
    const oldX = p.x,
      oldZ = p.z;
    if (collides(p.x + v.x * dt, p.z)) v.x *= -0.6;
    else p.x += v.x * dt;
    if (collides(p.x, p.z + v.z * dt)) v.z *= -0.6;
    else p.z += v.z * dt;
    const onRug = isOnRug(p.x, p.z);
    const floor = ballRadius + (onRug ? 0.02 : 0);
    v.y -= 9.8 * dt;
    p.y += v.y * dt;
    if (p.y <= floor) {
      p.y = floor;
      v.y = v.y < -0.6 ? -v.y * 0.5 : 0;
    }
    const drag = Math.exp(-(p.y > floor + 0.01 ? 0.2 : onRug ? 1.5 : 0.85) * dt);
    v.x *= drag;
    v.z *= drag;
    if (p.y === floor && Math.hypot(v.x, v.z) < 0.06) {
      v.x = 0;
      v.z = 0;
    }
    const rolled = Math.hypot(p.x - oldX, p.z - oldZ);
    if (rolled > 1e-5) {
      const axis = new THREE.Vector3(p.z - oldZ, 0, oldX - p.x).normalize();
      this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, rolled / ballRadius));
    }
    return kicked;
  }

  private addClock() {
    const clock = new THREE.Group();
    clock.name = 'wall-clock';
    clock.position.set(-6.08, 2.62, -3.05);
    clock.rotation.y = Math.PI / 2;
    this.scene.add(clock);
    const wood = new THREE.MeshStandardMaterial({ color: 0x6e543c, roughness: 0.6 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.028, 16, 64), wood);
    rim.position.z = 0.04;
    rim.castShadow = true;
    clock.add(rim);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#e9e4d3';
    ctx.fillRect(0, 0, 512, 512);
    ctx.translate(256, 256);
    ctx.fillStyle = '#24372a';
    for (let i = 0; i < 60; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 30);
      if (i % 5) ctx.fillRect(-1.5, -232, 3, 12);
      else ctx.fillRect(-4, -232, 8, 34);
      ctx.restore();
    }
    ctx.font = '500 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [text, x, y] of [
      ['12', 0, -165],
      ['3', 170, 4],
      ['6', 0, 170],
      ['9', -170, 4],
    ] as const)
      ctx.fillText(text, x, y);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.33, 64),
      new THREE.MeshStandardMaterial({ map, roughness: 0.85 }),
    );
    face.position.z = 0.03;
    clock.add(face);
    const hand = (width: number, length: number, color: number, z: number) => {
      const pivot = new THREE.Group();
      pivot.position.z = z;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, length, 0.006),
        new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
      );
      mesh.position.y = length / 2 - 0.035;
      pivot.add(mesh);
      clock.add(pivot);
      return pivot;
    };
    const hands = {
      hour: hand(0.02, 0.2, 0x1d2b22, 0.042),
      minute: hand(0.014, 0.29, 0x1d2b22, 0.05),
      second: hand(0.005, 0.3, 0xb0763c, 0.058),
    };
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 20), wood);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.064;
    clock.add(cap);
    return hands;
  }

  private addSteam(cup: THREE.Vector3) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(1, 2);
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,.8)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,.28)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(canvas);
    for (let i = 0; i < 5; i++) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map, color: 0xe6eadf, transparent: true, opacity: 0, depthWrite: false }),
      );
      sprite.position.copy(cup);
      sprite.userData.origin = cup.clone();
      this.scene.add(sprite);
      this.steam.push({ sprite, phase: i / 5 });
    }
  }

  private addSky() {
    const centerX = (windowOpening.left + windowOpening.right) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 8;
    const ctx = canvas.getContext('2d')!,
      trail = ctx.createLinearGradient(0, 0, 256, 0);
    trail.addColorStop(0, 'rgba(220,238,255,0)');
    trail.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = trail;
    ctx.fillRect(0, 2, 256, 4);
    const meteor = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.035),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true,
        opacity: 0,
        fog: false,
        toneMapped: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    meteor.scale.setScalar(skyScale);
    meteor.position.set(centerX, 40, 6.4 + 5 * skyScale);
    meteor.renderOrder = 10;
    meteor.visible = false;
    this.scene.add(meteor);
    return meteor;
  }

  // Walking past close by gives the seat a gentle turn; it settles back on its own.
  updateChair(
    dt: number,
    chair: THREE.Object3D,
    top: THREE.Object3D,
    x: number,
    z: number,
    speedX: number,
    speedZ: number,
  ) {
    const rx = x - chair.position.x,
      rz = z - chair.position.z,
      distance = Math.hypot(rx, rz);
    if (distance < 1.05) this.chairSpin += ((rz * speedX - rx * speedZ) / Math.max(distance, 0.5)) * 2.2 * dt;
    this.chairSpin += (-top.rotation.y * 1.6 - this.chairSpin * 1.5) * dt;
    // The backrest must not swing into the desk.
    const angle = top.rotation.y + this.chairSpin * dt,
      limited = THREE.MathUtils.clamp(angle, -1 - chairRest, 1 - chairRest);
    if (limited !== angle) this.chairSpin *= -0.2;
    top.rotation.y = limited;
  }

  update(dt: number, time: number, animate: boolean, night: number) {
    const now = new Date(),
      seconds = now.getSeconds() + (animate ? now.getMilliseconds() / 1000 : 0),
      minutes = now.getMinutes() + seconds / 60;
    this.hands.second.rotation.z = (-seconds * Math.PI) / 30;
    this.hands.minute.rotation.z = (-minutes * Math.PI) / 30;
    this.hands.hour.rotation.z = (-((now.getHours() % 12) + minutes / 60) * Math.PI) / 6;
    if (!animate) return;
    for (const { sprite, phase } of this.steam) {
      const life = (time * 0.16 + phase) % 1,
        origin = sprite.userData.origin as THREE.Vector3;
      sprite.position.set(
        origin.x + Math.sin(life * 5 + phase * 9 + time * 0.3) * 0.022 * (0.3 + life),
        origin.y + 0.03 + life * 0.3,
        origin.z,
      );
      sprite.scale.set(0.07 + life * 0.09, 0.13 + life * 0.14, 1);
      sprite.material.opacity = Math.sin(life * Math.PI) * 0.15;
    }
    this.nextMeteor -= dt;
    if (this.nextMeteor <= 0 && night > 0.6) {
      this.nextMeteor = 12 + Math.random() * 14;
      this.meteorTime = 0;
      const direction = Math.random() < 0.5 ? -1 : 1;
      this.meteor.userData.direction = direction;
      this.meteor.userData.startX =
        (windowOpening.left + windowOpening.right) / 2 - direction * 1.6 + (Math.random() - 0.5);
      this.meteor.userData.startY = 4.6 + Math.random() * 0.7;
      this.meteor.rotation.z = direction > 0 ? -0.32 : Math.PI + 0.32;
    }
    this.meteor.visible = this.meteorTime < 1;
    if (this.meteor.visible) {
      this.meteorTime += dt / 0.9;
      const travelled = this.meteorTime * 3.4;
      const centerX = (windowOpening.left + windowOpening.right) / 2;
      this.meteor.position.x =
        centerX +
        (this.meteor.userData.startX - centerX + this.meteor.userData.direction * travelled * 0.95) * skyScale;
      this.meteor.position.y = 1.65 + (this.meteor.userData.startY - 1.65 - travelled * 0.315) * skyScale;
      (this.meteor.material as THREE.MeshBasicMaterial).opacity =
        Math.max(0, Math.sin(Math.min(1, this.meteorTime) * Math.PI)) * 0.9;
    }
  }
}
