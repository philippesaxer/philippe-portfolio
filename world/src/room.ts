import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { addWorkspaceAssets } from '../../workspace-assets.js';
import { FootballArea } from './football';
import { floorMaterial } from './materials';
import { addDecor } from './decor';
import { plantTime } from './furnishings';
import { BeatStation, ProjectBoard } from './stations';
import { createMusicStudio } from './music-studio';
import { addBeatCorner, addCeiling, addFloorLamp, addWindow, InteractionMarkers } from './atmosphere';
import { RoomLife } from './life';
import { RoomLamps } from './lamps';
import { DeskScreen } from './desk-screen';
import type { WindowView } from './daylight';
import type { StationId } from './data';
import { createOfficeChair, createStool } from './seating';

export class Room {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.08, 800);
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  football: FootballArea;
  roomShell: THREE.Group;
  desk: THREE.Group;
  beats: BeatStation;
  board: ProjectBoard;

  decorReady: Promise<void>;
  quality = 'high';
  focusMode = false;
  markers: InteractionMarkers;
  life: RoomLife;
  laptop: THREE.Mesh;
  laptopPower = 0;
  lamps = new RoomLamps();
  deskScreen: DeskScreen;
  window: WindowView;
  chair: THREE.Group;
  chairTop: THREE.Object3D;
  private neon: THREE.MeshBasicMaterial;
  private neonTime = 0;
  private beatsAwake = false;
  private fill: { hemisphere: THREE.Light; key: THREE.Light; desk: THREE.Light; beats: THREE.Light };
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(0x101c16);
    this.scene.fog = new THREE.Fog(0x101c16, 13, 32);
    const environment = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(environment, 0.04).texture;
    this.scene.environmentIntensity = 0.22;
    environment.dispose();
    pmrem.dispose();
    const hemisphere = new THREE.HemisphereLight(0xd2ebc8, 0x19180f, 1.1);
    this.scene.add(hemisphere);
    const light = new THREE.DirectionalLight(0xffd2a1, 2.25);
    light.position.set(-5, 8, 5);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 25 });
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 3;
    this.scene.add(light);
    const glow = new THREE.PointLight(0xb8efb6, 10, 6, 2);
    glow.position.set(0, 2.3, -4.5);
    this.scene.add(glow);
    const warm = new THREE.PointLight(0xffc58e, 18, 9, 2);
    warm.position.set(-4.2, 3, 0);
    this.scene.add(warm);
    this.fill = { hemisphere, key: light, desk: glow, beats: warm };
    const mat = (color: number, options: any = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...options });
    const dark = mat(0x17261d),
      wall = mat(0x213a29),
      wood = mat(0x886a4e),
      ivory = mat(0xe3ddcb),
      metal = mat(0x60736a, { metalness: 0.6, roughness: 0.35 });
    const box = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      r = 0,
    ) => {
      const mesh = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    this.roomShell = new THREE.Group();
    this.scene.add(this.roomShell);
    box(this.roomShell, 12.4, 0.2, 13, floorMaterial(), 0, -0.1, 0);
    box(this.roomShell, 12.4, 5, 0.2, wall, 0, 2.5, -6.4);
    this.window = addWindow(this.roomShell, wall);
    box(this.roomShell, 0.2, 5, 13, wall, -6.2, 2.5, 0);
    box(this.roomShell, 0.2, 5, 13, wall, 6.2, 2.5, 0);
    box(this.roomShell, 12.4, 0.2, 13, mat(0x24372a), 0, 5.1, 0);
    this.lamps.add(addCeiling(this.roomShell), new THREE.Vector3(0, 3.5, -4.2), 5.5);
    // Skirting, wall panels and ceiling lights anchor the room visually.
    for (const z of [-6.28, 6.28]) {
      box(this.roomShell, 12.2, 0.16, 0.06, wood, 0, 0.1, z);
      box(this.roomShell, 12.2, 0.055, 0.06, metal, 0, 3.3, z);
    }
    // Panels on the back wall match the front, leaving the window and board free.
    for (const x of [-5.5, -1.75, 1.75, 3.0, 4.25, 5.5])
      box(this.roomShell, 0.025, 2.9, 0.025, mat(0x2a4430), x, 1.7, 6.27);
    for (const x of [-6.06, 6.06]) {
      box(this.roomShell, 0.06, 0.16, 12.4, wood, x, 0.1, 0);
      box(this.roomShell, 0.06, 0.055, 12.4, metal, x, 3.3, 0);
    }
    for (const x of [-5.5, -4, -2.5, -1, 0.5, 2, 3.5, 5])
      box(this.roomShell, 0.025, 2.9, 0.025, mat(0x2a4430), x, 1.7, -6.27);
    for (const x of [-4, 0, 4]) {
      box(this.roomShell, 1.1, 0.035, 0.18, mat(0x25392c), x, 4.96, 0, 0.02);
      box(
        this.roomShell,
        0.85,
        0.012,
        0.08,
        mat(0xb9c9a8, { emissive: 0xd8e6c2, emissiveIntensity: 1.1 }),
        x,
        4.935,
        0,
        0.01,
      );
    }
    // Dimensions and furnishings mirror the existing procedural desk.
    const desk = (this.desk = new THREE.Group());
    desk.scale.setScalar(0.62);
    desk.position.set(0, 1.03, -4.25);
    this.scene.add(desk);
    box(desk, 7.15, 0.25, 4.35, wood, 0, 0, 0, 0.07);
    box(desk, 7.18, 0.055, 4.38, wood, 0, 0.15, 0, 0.04);
    for (const x of [-3.05, 3.05]) for (const z of [-1.75, 1.75]) box(desk, 0.17, 1.65, 0.17, dark, x, -0.85, z, 0.04);
    box(desk, 4.1, 0.035, 1.8, mat(0x344940), -0.1, 0.2, 0.55, 0.1);
    box(desk, 1.15, 0.1125, 0.98, dark, -0.4, 0.23375, -1.305, 0.04);
    box(desk, 0.13, 0.72, 0.14, metal, -0.4, 0.6, -1.65, 0.03);
    box(desk, 2.8, 1.66, 0.15, dark, -0.4, 1.48, -1.52, 0.07);
    this.deskScreen = new DeskScreen();
    const screen = this.deskScreen.mesh;
    screen.position.set(-0.4, 1.49, -1.435);
    desk.add(screen);
    box(desk, 2.45, 0.14, 0.91, dark, -0.47, 0.29, 0.48, 0.07);
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 8; col++)
        box(desk, 0.245, 0.095, 0.34, ivory, -1.415 + col * 0.27, 0.4, 0.265 + row * 0.41, 0.025);
    // The original accessories were made for supporting surfaces in the old scene.
    // Add those surfaces here and align each object with them.
    box(desk, 1.5, 0.105, 1.34, mat(0x526a5a), 2.15, 0.23, 0.98, 0.025);
    box(desk, 1.42, 0.04, 1.26, ivory, 2.15, 0.3025, 0.98, 0.015);
    const mouse = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 32, 24),
      mat(0x293b33, { roughness: 0.32, metalness: 0.12 }),
    );
    mouse.scale.set(0.82, 0.42, 1.28);
    mouse.position.set(1.1, 0.35, 0.4);
    mouse.castShadow = true;
    desk.add(mouse);
    const beforeAssets = desk.children.length;
    const accessories = addWorkspaceAssets(desk);
    accessories.lamp.position.y = -0.045;
    this.lamps.add(accessories.lampLight, new THREE.Vector3(-1.44, 2.3, -5.18), 4.2);
    accessories.headphones.position.y = 0.14;
    accessories.pencil.position.y = 0.35;
    for (const object of desk.children.slice(beforeAssets)) {
      if (object instanceof THREE.Group && Math.abs(object.position.y - 0.23) < 0.001) object.position.y = 0.1775;
    }
    // The same laptop, MIDI keyboard and monitors are used on the dedicated beat page.
    const studio = createMusicStudio(1.65);
    studio.root.position.set(-5.22, 1.02, 0);
    studio.root.rotation.y = Math.PI / 2;
    studio.root.scale.setScalar(0.55);
    this.scene.add(studio.root);
    this.laptop = studio.screen;
    studio.draw({ index: 0, playing: false, elapsed: 0, duration: 0, compact: false, preview: true });
    // Keep the legacy player detached; its old URL redirects to the new studio.
    this.beats = new BeatStation(
      new THREE.Scene(),
      document.querySelector('#beat-audio') as HTMLAudioElement,
      document.querySelector('#beat-upload') as HTMLInputElement,
    );
    this.board = new ProjectBoard(this.scene, document.querySelector('#project-input') as HTMLInputElement);
    this.football = new FootballArea(this.scene, this.renderer);
    // The coffee cup stands on the scaled desk; its steam lives in room units.
    this.life = new RoomLife(this.scene, new THREE.Vector3(-1.488, 1.4, -4.343));
    this.football.onBallModel = (model) => this.life.setBallModel(model);
    this.decorReady = addDecor(this.scene);
    const chair = createOfficeChair();
    chair.scale.setScalar(1.3);
    chair.position.set(0.95, 0, -2.75);
    chair.rotation.y = 0.42;
    this.scene.add(chair);
    this.chair = chair;
    this.chairTop = chair.getObjectByName('chair-top')!;
    const stool = createStool();
    stool.scale.setScalar(1.15);
    stool.position.set(-4.55, 0, 0.6);
    this.scene.add(stool);
    this.neon = addBeatCorner(this.scene);
    this.lamps.add(addFloorLamp(this.scene), new THREE.Vector3(5.6, 1.76, 5.85), 4.2);
    this.markers = new InteractionMarkers(this.scene);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.16, 0.5, 0.9));
    this.composer.addPass(new OutputPass());
    this.resize();
    this.setQuality('high');
  }
  setQuality(value: string) {
    if ((value === 'performance') !== (this.quality === 'performance')) this.window.setDetail(value !== 'performance');
    this.quality = value;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, value === 'performance' ? 1 : 1.5));
    this.renderer.shadowMap.enabled = value !== 'performance';
    this.resize();
  }
  update(dt: number, time: number, nearest: StationId | null, showMarkers: boolean, animate: boolean) {
    this.markers.update(dt, time, nearest, showMarkers, animate);
    this.window.update(dt, time, animate);
    this.life.update(dt, time, animate, this.window.phase.night);
    this.deskScreen.update(dt, animate);
    this.football.updateDoors(dt, this.camera.position.x, this.camera.position.z, animate);
    if (animate) plantTime.value = time;
    // The beat laptop sleeps until someone comes close.
    const distance = Math.hypot(this.camera.position.x + 5.22, this.camera.position.z);
    if (!this.beatsAwake && distance < 4) {
      this.beatsAwake = true;
      this.neonTime = 0;
    } else if (distance > 4.6) this.beatsAwake = false;
    this.laptopPower = animate ? THREE.MathUtils.damp(this.laptopPower, this.beatsAwake ? 1 : 0, 3.5, dt) : 1;
    (this.laptop.material as THREE.MeshBasicMaterial).color.setScalar(0.05 + this.laptopPower * 0.95);
    // The neon sign stutters twice before it stays on, well below a harmful flash rate.
    this.neonTime += dt;
    const start = this.neonTime,
      stutter = start < 0.12 ? 0.7 : start < 0.45 ? 0.2 : start < 0.6 ? 0.85 : start < 0.95 ? 0.35 : 1;
    const neon = !animate ? 1 : this.beatsAwake ? stutter : THREE.MathUtils.damp(this.neon.color.r, 0.16, 4, dt);
    this.neon.color.setScalar(neon);
    // Without lamps the room falls back to window light and screens.
    const lit = this.lamps.update(dt, animate),
      day = this.window.phase.day;
    this.fill.hemisphere.intensity = 1.1 * (0.45 + 0.55 * lit) + day * 0.45;
    this.fill.key.intensity = 2.25 * (0.25 + 0.75 * lit);
    this.fill.desk.intensity = 10 * (0.3 + 0.7 * lit);
    this.fill.beats.intensity = 18 * (0.55 + 0.45 * lit) * (0.7 + 0.3 * neon);
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
    this.composer.setSize(innerWidth, innerHeight);
  }
  render() {
    this.window.cull(this.camera);
    if (this.quality === 'performance' || this.focusMode) this.renderer.render(this.scene, this.camera);
    else this.composer.render();
  }
}
