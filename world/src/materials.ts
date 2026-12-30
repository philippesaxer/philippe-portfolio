import * as THREE from 'three';

// Subtle oak grain and seams give the floor depth without downloading textures.
// Repeat values give planks of roughly 30 cm by 3 m across the 12 m room.
export function floorMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#70583f';
  ctx.fillRect(0, 0, 1024, 1024);
  let seed = 1825;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const row = 128;
  for (let y = 0; y < 1024; y += row) {
    ctx.fillStyle = random() > 0.5 ? 'rgba(41,28,19,.11)' : 'rgba(222,184,125,.06)';
    ctx.fillRect(0, y, 1024, row - 2);
    ctx.fillStyle = 'rgba(26,20,14,.43)';
    ctx.fillRect(0, y, 1024, 2);
    // Staggered butt joints so neighbouring planks never line up.
    const offset = Math.floor(random() * 340);
    for (let seam = offset; seam < 1024; seam += 340) ctx.fillRect(seam, y, 2, row);
    for (let i = 0; i < 72; i++) {
      const lineY = y + random() * row;
      ctx.strokeStyle = random() > 0.5 ? 'rgba(30,18,9,.08)' : 'rgba(233,195,137,.06)';
      ctx.lineWidth = 0.5 + random() * 1.3;
      ctx.beginPath();
      ctx.moveTo(0, lineY);
      ctx.bezierCurveTo(300, lineY + random() * 4 - 2, 700, lineY + random() * 4 - 2, 1024, lineY + random() * 3 - 1);
      ctx.stroke();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.4, 5.5);
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.02 });
}
