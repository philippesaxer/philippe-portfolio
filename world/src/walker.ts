import * as THREE from 'three';
import { collides } from './collision';
import { isOnRug } from './life';
import type { Sounds } from './sounds';

export const eyeHeight = 1.65;
const gravity = 14.4,
  walkSpeed = 2.7,
  sprintSpeed = 4.4;

export interface WalkInput {
  forward: number;
  side: number;
  running: boolean;
}

// Moves the visitor's eyes through the room: walking, collisions, jumping and footsteps.
export class Walker {
  // Horizontal speed; `y` is the speed along the room's z axis.
  readonly velocity = new THREE.Vector2();
  jumpHeight = 0;
  private jumpVelocity = 0;
  private landingDip = 0;
  private stridePhase = 0;
  private strideAmount = 0;
  private lastStep = 0;

  constructor(
    private position: THREE.Vector3,
    private sounds: Sounds,
    private reducedMotion: boolean,
  ) {}

  reset() {
    this.velocity.set(0, 0);
    this.jumpHeight = this.jumpVelocity = this.landingDip = this.stridePhase = this.strideAmount = 0;
  }

  jump() {
    if (!this.airborne) this.jumpVelocity = this.reducedMotion ? 2.6 : 4.2;
  }

  update(dt: number, time: number, yaw: number, input: WalkInput) {
    const distance = this.walk(dt, yaw, input);
    this.fall(dt);
    const moving = distance > dt * 0.6 && !this.airborne;
    this.bob(dt, distance, moving && !this.reducedMotion);
    const stepInterval = (0.48 * walkSpeed) / Math.max(distance / dt, walkSpeed * 0.5);
    if (moving && time - this.lastStep > stepInterval) {
      this.sounds.footstep(isOnRug(this.position.x, this.position.z));
      this.lastStep = time;
    }
  }

  private get airborne() {
    return this.jumpHeight > 0 || this.jumpVelocity !== 0;
  }

  // Returns the distance covered in this frame.
  private walk(dt: number, yaw: number, { forward, side, running }: WalkInput) {
    // Keys always give full speed; the stick also allows a slow walk.
    const speed = (running ? sprintSpeed : walkSpeed) / Math.max(1, Math.hypot(forward, side));
    const targetX = (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * speed;
    const targetZ = (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * speed;
    // Ease into and out of motion; slightly faster braking than accelerating feels responsive.
    const rate = this.reducedMotion ? 30 : forward || side ? 9 : 12;
    const { velocity, position } = this;
    velocity.x = THREE.MathUtils.damp(velocity.x, targetX, rate, dt);
    velocity.y = THREE.MathUtils.damp(velocity.y, targetZ, rate, dt);
    const { x, z } = position;
    const nextX = x + velocity.x * dt,
      nextZ = z + velocity.y * dt;
    if (collides(nextX, position.z)) velocity.x = 0;
    else position.x = nextX;
    if (collides(position.x, nextZ)) velocity.y = 0;
    else position.z = nextZ;
    return Math.hypot(position.x - x, position.z - z);
  }

  private fall(dt: number) {
    if (this.airborne) {
      this.jumpHeight += this.jumpVelocity * dt - 0.5 * gravity * dt * dt;
      this.jumpVelocity -= gravity * dt;
      if (this.jumpHeight <= 0) {
        this.jumpHeight = this.jumpVelocity = 0;
        this.landingDip = this.reducedMotion ? 0 : 0.045;
        this.sounds.tone(85, 0.045);
      }
    }
    this.landingDip = THREE.MathUtils.damp(this.landingDip, 0, 12, dt);
  }

  private bob(dt: number, distance: number, walking: boolean) {
    this.strideAmount = THREE.MathUtils.damp(this.strideAmount, walking ? 1 : 0, 10, dt);
    if (walking) this.stridePhase += (distance / walkSpeed) * 10;
    this.position.y =
      eyeHeight + this.jumpHeight - this.landingDip + Math.sin(this.stridePhase) * 0.025 * this.strideAmount;
  }
}
