import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const shadowed = <T extends THREE.Mesh>(mesh: T) => { mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };

// Office chair, pulled out slightly from the desk. Armrests stay below the desk top (0.95 m) at scale 1.3. Local origin is on the floor under the gas lift.
export function createOfficeChair() {
  const chair = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color: 0x26332c, roughness: .95 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x151d19, roughness: .6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb9c4bd, roughness: .25, metalness: .9 });

  // Five-star base with casters.
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2;
    const arm = shadowed(new THREE.Mesh(new RoundedBoxGeometry(.34, .045, .06, 2, .02), trim));
    arm.position.set(Math.cos(angle) * .17, .09, Math.sin(angle) * .17); arm.rotation.y = -angle; arm.rotation.z = .08; chair.add(arm);
    const caster = shadowed(new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), trim));
    caster.scale.set(1, .9, .55); caster.position.set(Math.cos(angle) * .33, .035, Math.sin(angle) * .33); caster.rotation.y = -angle; chair.add(caster);
  }
  const hub = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .07, 16), trim)); hub.position.y = .1; chair.add(hub);
  const lift = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .34, 12), chrome)); lift.position.y = .3; chair.add(lift);
  const sleeve = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, .14, 14), trim)); sleeve.position.y = .2; chair.add(sleeve);
  // Everything above the gas lift turns.
  const top = new THREE.Group(); top.name = 'chair-top'; chair.add(top);
  const mechanism = shadowed(new THREE.Mesh(new THREE.BoxGeometry(.24, .05, .22), trim)); mechanism.position.y = .48; top.add(mechanism);

  // Seat, backrest and armrests.
  const seat = shadowed(new THREE.Mesh(new RoundedBoxGeometry(.5, .085, .48, 4, .04), fabric)); seat.position.y = .545; top.add(seat);
  const spine = shadowed(new THREE.Mesh(new RoundedBoxGeometry(.06, .34, .03, 2, .012), trim));
  spine.position.set(0, .68, .245); spine.rotation.x = -.12; top.add(spine);
  const back = shadowed(new THREE.Mesh(new RoundedBoxGeometry(.46, .5, .07, 4, .035), fabric));
  back.position.set(0, .98, .29); back.rotation.x = -.14; top.add(back);
  const lumbar = shadowed(new THREE.Mesh(new RoundedBoxGeometry(.4, .08, .02, 2, .01), trim));
  lumbar.position.set(0, .83, .25); lumbar.rotation.x = -.14; top.add(lumbar);
  for (const side of [-1, 1]) {
    const post = shadowed(new THREE.Mesh(new RoundedBoxGeometry(.03, .16, .05, 2, .01), trim)); post.position.set(side * .26, .61, .04); top.add(post);
    const rest = shadowed(new THREE.Mesh(new RoundedBoxGeometry(.06, .03, .26, 2, .012), trim)); rest.position.set(side * .26, .7, .02); top.add(rest);
  }
  return chair;
}

// Simple studio stool with a round padded seat and a foot ring.
export function createStool() {
  const stool = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b3530, roughness: .4, metalness: .6 });
  const cushion = new THREE.MeshStandardMaterial({ color: 0x7a5a44, roughness: .7 });
  for (let i = 0; i < 4; i++) {
    const angle = i / 4 * Math.PI * 2 + Math.PI / 4;
    const leg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.014, .018, .68, 8), metal));
    leg.position.set(Math.cos(angle) * .13, .34, Math.sin(angle) * .13);
    leg.rotation.z = Math.cos(angle) * .12; leg.rotation.x = -Math.sin(angle) * .12; stool.add(leg);
  }
  const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(.15, .01, 8, 32), metal)); ring.rotation.x = Math.PI / 2; ring.position.y = .24; stool.add(ring);
  const seat = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.17, .16, .06, 32), cushion)); seat.position.y = .7; stool.add(seat);
  return stool;
}
