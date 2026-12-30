const wallX = 5.85,
  wallZ = 6.05;
// Furniture standing against the walls: [min x, max x, min z, max z].
const blocks = [
  [-2.55, 2.55, -Infinity, -2.6], // desk
  [-Infinity, -4.35, -1.8, 1.8], // beat corner
  [4.48, Infinity, -1.98, 1.98], // football locker
  [-Infinity, -4.88, 2.5, 5.5], // bookcase
  [1.78, 5.32, 4.75, Infinity], // sofa
];
// Round things: [x, z, radius].
const circles = [
  [5.15, -4.7, 0.78], // floor plant
  [-5.15, -4.75, 0.78], // floor plant
  [5.6, 5.85, 0.5], // floor lamp
  [0.95, -2.75, 0.5], // office chair
];

export function collides(x: number, z: number) {
  return (
    Math.abs(x) > wallX ||
    Math.abs(z) > wallZ ||
    blocks.some(([minX, maxX, minZ, maxZ]) => x > minX && x < maxX && z > minZ && z < maxZ) ||
    circles.some(([centerX, centerZ, radius]) => Math.hypot(x - centerX, z - centerZ) < radius)
  );
}
