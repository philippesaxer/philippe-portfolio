import { fitCanvasText } from '../../canvas-text.js';
import { t } from '../../i18n.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { beats } from './data';
import { createBoardArt } from './board-art';
import { markerStorageKey, readMarkerInk, type MarkerStroke } from './marker-ink';

const W = 2048,
  H = 1152;
type HitBox = { x: number; y: number; w: number; h: number; action: () => void };
const inside = (x: number, y: number, b: HitBox) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 24) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight = '500',
  translate = true,
  maxWidth = W - x - 40,
) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px system-ui';
  fitCanvasText(ctx, translate ? t(text) : text, x, y, maxWidth);
}
function clipped(text: string, max = 35) {
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}
function display(scene: THREE.Scene, width: number, height: number, position: THREE.Vector3, rotationY: number) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const frame = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.12, height + 0.12, 0.11, 4, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x202d25, roughness: 0.48, metalness: 0.35 }),
  );
  frame.position.copy(position);
  frame.rotation.y = rotationY;
  frame.castShadow = true;
  scene.add(frame);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  screen.position.copy(position).add(new THREE.Vector3(Math.sin(rotationY) * 0.061, 0, Math.cos(rotationY) * 0.061));
  screen.rotation.y = rotationY;
  scene.add(screen);
  return { canvas, texture, screen, frame, ctx: canvas.getContext('2d')! };
}
function button(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  active = false,
  size = 48,
) {
  panel(ctx, x, y, w, h, active ? '#c7dfbd' : '#315443', 30);
  label(ctx, text, x + 38, y + h * 0.64, size, active ? '#14281c' : '#f0f5ed', '700', true, w - 65);
}

export class BeatStation {
  mobile = matchMedia('(pointer: coarse)').matches;
  view: ReturnType<typeof display>;
  hits: HitBox[] = [];
  tracks: { title: string; url: string }[] = beats.map((item) => ({ ...item }));
  index = 0;
  localUrl: string | null = null;
  message = '';
  constructor(
    scene: THREE.Scene,
    private audio: HTMLAudioElement,
    private upload: HTMLInputElement,
  ) {
    this.view = display(scene, 1.65, 0.93, new THREE.Vector3(-4.88, 1.88, 0), Math.PI / 2);
    const stem = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.24, 0.11),
      new THREE.MeshStandardMaterial({ color: 0x26392d, metalness: 0.4, roughness: 0.5 }),
    );
    stem.position.set(-5.05, 1.3, 0);
    scene.add(stem);
    upload.addEventListener('change', () => {
      const file = upload.files?.[0];
      if (!file) return;
      if (this.localUrl) URL.revokeObjectURL(this.localUrl);
      this.localUrl = URL.createObjectURL(file);
      this.tracks = [...beats.map((item) => ({ ...item })), { title: file.name, url: this.localUrl }];
      this.index = this.tracks.length - 1;
      this.audio.src = this.localUrl;
      this.play();
    });
    for (const event of ['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended', 'error'])
      audio.addEventListener(event, () => this.draw());
    this.draw();
  }
  play() {
    const track = this.tracks[this.index];
    if (!track) {
      this.upload.click();
      return;
    }
    if (this.audio.src !== new URL(track.url, location.href).href) this.audio.src = track.url;
    if (this.audio.paused) {
      void this.audio
        .play()
        .then(() => {
          this.message = '';
          this.draw();
        })
        .catch(() => {
          this.message = 'Wiedergabe nicht möglich';
          this.draw();
        });
    } else this.audio.pause();
    this.draw();
  }
  step(delta: number) {
    if (!this.tracks.length) return;
    this.index = (this.index + delta + this.tracks.length) % this.tracks.length;
    this.audio.src = this.tracks[this.index].url;
    void this.audio.play().catch(() => {
      this.message = 'Wiedergabe nicht möglich';
      this.draw();
    });
    this.draw();
  }
  draw() {
    if (this.mobile) {
      this.drawMobile();
      return;
    }
    const { ctx, texture } = this.view;
    ctx.fillStyle = '#10251b';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 70, 60, W - 140, H - 120, '#1b3929', 46);
    label(ctx, 'Philippe Saxer', 140, 170, 44, '#adccaa', '500');
    label(ctx, 'Beat Station', 140, 310, 104, '#f0f4e9', '700');
    const track = this.tracks[this.index];
    label(
      ctx,
      track ? clipped(track.title, 30) : t('Noch keine Beats hinterlegt'),
      140,
      425,
      55,
      '#d2e3ce',
      '600',
      false,
    );
    label(
      ctx,
      track ? (this.audio.paused ? 'PAUSIERT' : 'WIRD GESPIELT') : 'Eigene Audiodatei direkt testen',
      140,
      500,
      37,
      '#aac3a6',
    );
    panel(ctx, 140, 560, 1768, 10, '#557661', 5);
    const pct =
      Number.isFinite(this.audio.duration) && this.audio.duration > 0
        ? this.audio.currentTime / this.audio.duration
        : 0;
    panel(ctx, 140, 560, Math.max(0, 1768 * pct), 10, '#bfdfb2', 5);
    button(ctx, 'VORHERIG', 140, 665, 420, 110);
    button(ctx, this.audio.paused ? 'ABSPIELEN' : 'PAUSE', 585, 665, 470, 110, true);
    button(ctx, 'NÄCHSTER', 1080, 665, 420, 110);
    button(ctx, 'DATEI LADEN', 140, 835, 620, 100);
    label(ctx, this.message || 'Dateien bleiben auf diesem Gerät', 140, 1050, 34, '#b9cfb4');
    this.hits = [
      { x: 140, y: 665, w: 420, h: 110, action: () => this.step(-1) },
      { x: 585, y: 665, w: 470, h: 110, action: () => this.play() },
      { x: 1080, y: 665, w: 420, h: 110, action: () => this.step(1) },
      { x: 140, y: 835, w: 620, h: 100, action: () => this.upload.click() },
    ];
    texture.needsUpdate = true;
  }
  drawMobile() {
    const { ctx, texture } = this.view;
    ctx.fillStyle = '#10251b';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 50, 45, W - 100, H - 90, '#1b3929', 42);
    label(ctx, 'Philippe Saxer', 120, 145, 62, '#adccaa', '500');
    label(ctx, 'Beat Station', 120, 300, 145, '#f0f4e9', '700');
    const track = this.tracks[this.index];
    label(ctx, track ? clipped(track.title, 22) : t('Noch keine Beats'), 120, 435, 84, '#d2e3ce', '600', false);
    label(
      ctx,
      track ? (this.audio.paused ? 'PAUSIERT' : 'WIRD GESPIELT') : 'Eigene Datei testen',
      120,
      525,
      62,
      '#aac3a6',
    );
    panel(ctx, 120, 585, 1808, 12, '#557661', 5);
    const pct =
      Number.isFinite(this.audio.duration) && this.audio.duration > 0
        ? this.audio.currentTime / this.audio.duration
        : 0;
    panel(ctx, 120, 585, Math.max(0, 1808 * pct), 12, '#bfdfb2', 5);
    button(ctx, 'ZURÜCK', 120, 655, 470, 140, false, 67);
    button(ctx, this.audio.paused ? 'PLAY' : 'PAUSE', 615, 655, 560, 140, true, 76);
    button(ctx, 'WEITER', 1200, 655, 450, 140, false, 68);
    button(ctx, 'DATEI LADEN', 120, 845, 900, 130, false, 70);
    label(ctx, this.message || 'Bleibt auf diesem Gerät', 120, 1080, 48, '#b9cfb4');
    this.hits = [
      { x: 120, y: 655, w: 470, h: 140, action: () => this.step(-1) },
      { x: 615, y: 655, w: 560, h: 140, action: () => this.play() },
      { x: 1200, y: 655, w: 450, h: 140, action: () => this.step(1) },
      { x: 120, y: 845, w: 900, h: 130, action: () => this.upload.click() },
    ];
    texture.needsUpdate = true;
  }
  click(uv: THREE.Vector2) {
    const b = this.hits.find((h) => inside(uv.x * W, (1 - uv.y) * H, h));
    b?.action();
    return !!b;
  }
}

// The room shows the same board artwork as the dedicated whiteboard page.
export class ProjectBoard {
  ink: MarkerStroke[] = [];
  editing = false;
  view: { screen: THREE.Object3D };
  private refresh: () => void;
  constructor(scene: THREE.Scene, _input: HTMLInputElement) {
    this.load();
    const board = createBoardArt(() => this.ink);
    board.root.scale.setScalar(3.1 / 23.5);
    board.root.position.set(0, 1.55, 6.08);
    board.root.rotation.y = Math.PI;
    scene.add(board.root);
    this.view = { screen: board.clickables[0] };
    this.refresh = board.refresh;
    window.addEventListener('pageshow', () => {
      this.load();
      this.draw();
    });
    window.addEventListener('storage', (event) => {
      if (event.key === markerStorageKey) {
        this.load();
        this.draw();
      }
    });
  }
  load() {
    try {
      this.ink = readMarkerInk();
    } catch {
      this.ink = [];
    }
  }
  draw() {
    this.refresh();
  }
  beginEdit() {
    location.href = '/whiteboard/';
  }
  click(_uv: THREE.Vector2) {
    return false;
  }
}
