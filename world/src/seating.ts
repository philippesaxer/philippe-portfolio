import * as THREE from 'three';
import { addMesh } from '../../three-helpers';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Office chair, pulled out slightly from the desk. Armrests stay below the desk top (0.95 m) at scale 1.3. Local origin is on the floor under the gas lift.
export function createOfficeChair() {
  const chair = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color: 0x26332c, roughness: 0.95 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x151d19, roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb9c4bd, roughness: 0.25, metalness: 0.9 });

  // Five-star base with casters.
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const arm = addMesh(chair, new RoundedBoxGeometry(0.34, 0.045, 0.06, 2, 0.02), trim);
    arm.position.set(Math.cos(angle) * 0.17, 0.09, Math.sin(angle) * 0.17);
    arm.rotation.y = -angle;
    arm.rotation.z = 0.08;
    const caster = addMesh(chair, new THREE.SphereGeometry(0.035, 12, 8), trim);
    caster.scale.set(1, 0.9, 0.55);
    caster.position.set(Math.cos(angle) * 0.33, 0.035, Math.sin(angle) * 0.33);
    caster.rotation.y = -angle;
  }
  const hub = addMesh(chair, new THREE.CylinderGeometry(0.05, 0.06, 0.07, 16), trim);
  hub.position.y = 0.1;
  const lift = addMesh(chair, new THREE.CylinderGeometry(0.025, 0.025, 0.34, 12), chrome);
  lift.position.y = 0.3;
  const sleeve = addMesh(chair, new THREE.CylinderGeometry(0.04, 0.045, 0.14, 14), trim);
  sleeve.position.y = 0.2;
  // Everything above the gas lift turns.
  const top = new THREE.Group();
  top.name = 'chair-top';
  chair.add(top);
  const mechanism = addMesh(top, new THREE.BoxGeometry(0.24, 0.05, 0.22), trim);
  mechanism.position.y = 0.48;

  // Seat, backrest and armrests.
  const seat = addMesh(top, new RoundedBoxGeometry(0.5, 0.085, 0.48, 4, 0.04), fabric);
  seat.position.y = 0.545;
  const spine = addMesh(top, new RoundedBoxGeometry(0.06, 0.34, 0.03, 2, 0.012), trim);
  spine.position.set(0, 0.68, 0.245);
  spine.rotation.x = -0.12;
  const back = addMesh(top, new RoundedBoxGeometry(0.46, 0.5, 0.07, 4, 0.035), fabric);
  back.position.set(0, 0.98, 0.29);
  back.rotation.x = -0.14;
  const lumbar = addMesh(top, new RoundedBoxGeometry(0.4, 0.08, 0.02, 2, 0.01), trim);
  lumbar.position.set(0, 0.83, 0.25);
  lumbar.rotation.x = -0.14;
  for (const side of [-1, 1]) {
    const post = addMesh(top, new RoundedBoxGeometry(0.03, 0.16, 0.05, 2, 0.01), trim);
    post.position.set(side * 0.26, 0.61, 0.04);
    const rest = addMesh(top, new RoundedBoxGeometry(0.06, 0.03, 0.26, 2, 0.012), trim);
    rest.position.set(side * 0.26, 0.7, 0.02);
  }
  return chair;
}

// Simple studio stool with a round padded seat and a foot ring.
export function createStool() {
  const stool = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b3530, roughness: 0.4, metalness: 0.6 });
  const cushion = new THREE.MeshStandardMaterial({ color: 0x7a5a44, roughness: 0.7 });
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = addMesh(stool, new THREE.CylinderGeometry(0.014, 0.018, 0.68, 8), metal);
    leg.position.set(Math.cos(angle) * 0.13, 0.34, Math.sin(angle) * 0.13);
    leg.rotation.z = Math.cos(angle) * 0.12;
    leg.rotation.x = -Math.sin(angle) * 0.12;
  }
  const ring = addMesh(stool, new THREE.TorusGeometry(0.15, 0.01, 8, 32), metal);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.24;
  const seat = addMesh(stool, new THREE.CylinderGeometry(0.17, 0.16, 0.06, 32), cushion);
  seat.position.y = 0.7;
  return stool;
}
