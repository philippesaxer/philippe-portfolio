import * as THREE from 'three';

type Rgb = [number, number, number];
const clamp = THREE.MathUtils.clamp;

// Approximate height of the sun in degrees for central Europe, from the visitor's own clock.
export function sunElevation(date: Date) {
  const start = new Date(date.getFullYear(), 0, 1);
  const day = (date.getTime() - start.getTime()) / 864e5;
  const winterOffset = Math.max(start.getTimezoneOffset(), new Date(date.getFullYear(), 6, 1).getTimezoneOffset());
  const summerTime = (winterOffset - date.getTimezoneOffset()) / 60;
  const hours = date.getHours() + date.getMinutes() / 60 - summerTime;
  const latitude = 47.4 * Math.PI / 180, declination = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * (day + 10) / 365);
  const hourAngle = (hours - 12.4) * 15 * Math.PI / 180;
  return Math.asin(Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle)) * 180 / Math.PI;
}

// Three shares that always add up to one.
export function dayPhase(elevation: number) {
  const day = THREE.MathUtils.smoothstep(elevation, 0, 9), night = 1 - THREE.MathUtils.smoothstep(elevation, -10, -1);
  return { day, night, dusk: 1 - day - night };
}
type Phase = ReturnType<typeof dayPhase>;

const mix = (phase: Phase, night: Rgb, dusk: Rgb, day: Rgb): Rgb => [0, 1, 2].map(i => night[i] * phase.night + dusk[i] * phase.dusk + day[i] * phase.day) as Rgb;
const css = (color: Rgb, alpha = 1) => `rgba(${color.map(Math.round).join(',')},${alpha})`;
const randomFrom = (seed: number) => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };

function drawSky(canvas: HTMLCanvasElement, phase: Phase) {
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 1280);
  sky.addColorStop(0, css(mix(phase, [5, 13, 20], [38, 48, 88], [70, 126, 178])));
  sky.addColorStop(.45, css(mix(phase, [16, 37, 58], [112, 84, 118], [112, 164, 201])));
  sky.addColorStop(.72, css(mix(phase, [41, 69, 90], [222, 134, 92], [168, 201, 214])));
  sky.addColorStop(1, css(mix(phase, [60, 91, 98], [240, 178, 112], [196, 214, 212])));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 2048, 1280);
  const random = randomFrom(9177), starlight = clamp(phase.night * 1.15 - .1, 0, 1);
  if (starlight > 0) for (let i = 0; i < 900; i++) {
    const x = random() * 2048, y = random() * 820, size = random() < .06 ? 2.2 : .6 + random() * 1.1;
    ctx.fillStyle = `rgba(235,245,255,${(.25 + random() * .7) * starlight})`;
    ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
  }
  if (phase.night > .02) {
    // Moon with a soft halo.
    ctx.globalAlpha = phase.night;
    const moonX = 1180, moonY = 300;
    const halo = ctx.createRadialGradient(moonX, moonY, 20, moonX, moonY, 260);
    halo.addColorStop(0, 'rgba(230,240,220,.55)'); halo.addColorStop(.25, 'rgba(190,215,205,.16)'); halo.addColorStop(1, 'rgba(120,160,170,0)');
    ctx.fillStyle = halo; ctx.fillRect(moonX - 260, moonY - 260, 520, 520);
    ctx.fillStyle = '#f2f4e6'; ctx.beginPath(); ctx.arc(moonX, moonY, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,190,170,.35)';
    for (const [dx, dy, r] of [[-18, -12, 13], [16, 10, 9], [-6, 22, 7], [22, -20, 6]]) { ctx.beginPath(); ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  if (phase.dusk > .02) {
    // The low sun warms the horizon.
    const glow = ctx.createRadialGradient(900, 890, 10, 900, 890, 620);
    glow.addColorStop(0, `rgba(255,226,160,${.85 * phase.dusk})`); glow.addColorStop(.12, `rgba(255,190,112,${.5 * phase.dusk})`); glow.addColorStop(1, 'rgba(255,140,90,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 200, 2048, 1080);
  }
  // Soft clouds, white by day and pink at dusk.
  const cloudiness = phase.day * .5 + phase.dusk * .3;
  if (cloudiness > .02) {
    const cloud = mix(phase, [120, 140, 160], [255, 176, 150], [246, 249, 248]), place = randomFrom(5023);
    for (let i = 0; i < 9; i++) {
      const x = place() * 2048, y = 330 + place() * 430, size = 60 + place() * 70;
      for (let puff = 0; puff < 9; puff++) {
        const px = x + (puff - 4) * size * .55, py = y + (place() - .5) * size * .35, radius = size * (.55 + place() * .5) * (1 - Math.abs(puff - 4) * .13);
        ctx.save(); ctx.translate(px, py); ctx.scale(1.5, .55);
        const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        soft.addColorStop(0, css(cloud, cloudiness)); soft.addColorStop(1, css(cloud, 0));
        ctx.fillStyle = soft; ctx.fillRect(-radius, -radius, radius * 2, radius * 2); ctx.restore();
      }
    }
  }
}

// Hills with scattered village lights; drawn on a transparent layer for parallax.
function drawHills(canvas: HTMLCanvasElement, far: boolean, phase: Phase) {
  const ctx = canvas.getContext('2d')!; ctx.clearRect(0, 0, 2048, 512);
  const random = randomFrom(far ? 311 : 7741);
  ctx.fillStyle = css(far ? mix(phase, [27, 49, 65], [94, 74, 96], [112, 146, 146]) : mix(phase, [13, 26, 28], [38, 40, 44], [66, 98, 68]));
  ctx.beginPath(); ctx.moveTo(0, 512);
  const points: [number, number][] = [];
  for (let x = 0; x <= 2048; x += 32) {
    const y = (far ? 230 : 300) + Math.sin(x * (far ? .0021 : .0034) + (far ? 1.3 : .2)) * (far ? 90 : 60) + Math.sin(x * .011) * 14 + random() * 6;
    points.push([x, y]); ctx.lineTo(x, y);
  }
  ctx.lineTo(2048, 512); ctx.closePath(); ctx.fill();
  const lights = 1 - phase.day;
  if (!far && lights > .05) for (let i = 0; i < 70; i++) {
    const [x, y] = points[Math.floor(random() * points.length)];
    const ly = y + 30 + random() * 160;
    ctx.fillStyle = random() > .3 ? `rgba(255,214,140,${(.55 + random() * .45) * lights})` : `rgba(210,235,255,${.7 * lights})`;
    ctx.fillRect(x + random() * 30, ly, 3 + random() * 3, 3 + random() * 2);
  }
}

// The view outside and the light falling in follow the visitor's time of day.
export class WindowView {
  phase = dayPhase(-90);
  private drawn = Infinity;
  private wait = 0;
  private layers = [[2048, 1280], [2048, 512], [2048, 512]].map(([width, height]) => {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  });
  light = new THREE.SpotLight(0x9fbcd6, 9, 9, .62, .85, 1.6);
  sky = this.layers[0].texture; farHills = this.layers[1].texture; nearHills = this.layers[2].texture;

  constructor() { this.update(0); }

  update(dt: number) {
    this.wait -= dt; if (this.wait > 0) return;
    this.wait = 30;
    const elevation = sunElevation(new Date());
    // Redraw only when the sky would look different.
    if (Math.abs(elevation - this.drawn) < .6) return;
    const before = this.phase, first = this.drawn === Infinity; this.drawn = elevation;
    const phase = this.phase = dayPhase(elevation);
    if (!first && before.day === phase.day && before.night === phase.night) return;
    drawSky(this.layers[0].canvas, phase); drawHills(this.layers[1].canvas, true, phase); drawHills(this.layers[2].canvas, false, phase);
    for (const { texture } of this.layers) texture.needsUpdate = true;
    const color = mix(phase, [159, 188, 214], [255, 176, 112], [232, 240, 246]);
    this.light.color.setRGB(color[0] / 255, color[1] / 255, color[2] / 255, THREE.SRGBColorSpace);
    this.light.intensity = 9 * phase.night + 16 * phase.dusk + 30 * phase.day;
  }
}
