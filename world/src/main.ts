import { translateDocument, t } from '../../i18n.js';
translateDocument();
import { gsap } from 'gsap';
import * as THREE from 'three';
import { Room } from './room';
import { FallScene } from './fall';
import { collides } from './collision';
import { roomObjects, type StationId } from './data';
import { Joystick } from './joystick';
import { Sounds } from './sounds';
import { readSetting, saveSetting } from './storage';
import { TouchTutorial } from './tutorial';
import { eyeHeight, Walker } from './walker';

type IntroWindow = Window & { __worldReturning?: boolean; __worldIntroSkip?: boolean };
type State = 'intro' | 'welcome' | 'playing' | 'panel' | 'seated' | 'transition';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('world');
const intro = $('intro'),
  welcome = $('welcome'),
  hud = $('hud'),
  settings = $('settings'),
  flash = $('portal-flash');
const interaction = $<HTMLButtonElement>('interact');
const touch = matchMedia('(pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const returning = Boolean((window as IntroWindow).__worldReturning);
const startAtDesk = new URLSearchParams(location.search).get('spawn') === 'desk';

let room: Room;
try {
  room = new Room(canvas);
} catch (error) {
  console.error(error);
  intro.hidden = true;
  $('error').hidden = false;
  throw error;
}
const { camera } = room;
camera.position.set(0, eyeHeight, startAtDesk ? -0.3 : 2.8);
camera.rotation.order = 'YXZ';
setFov(baseFov());

let state: State = 'intro';
let yaw = 0,
  pitch = 0;
const sounds = new Sounds();
const walker = new Walker(camera.position, sounds, reduced);
const keys = new Set<string>();
const joystick = new Joystick($('joystick'));

function setFov(fov: number) {
  camera.fov = fov;
  camera.updateProjectionMatrix();
}
// Portrait screens keep a comfortable horizontal field of view instead of a narrow tunnel.
function baseFov() {
  const { aspect } = camera;
  return aspect >= 1 ? 75 : Math.min(88, (2 * Math.atan(Math.tan((36 * Math.PI) / 180) / aspect) * 180) / Math.PI);
}
function releaseControls() {
  keys.clear();
  joystick.reset();
}

// ---- Arrival: the fall through the tunnel, the landing and the welcome card ----

const useIntro = !returning && !startAtDesk && !reduced;
let fall = useIntro ? new FallScene() : null;
let assetsReady = false,
  waitingForAssets = false,
  introTime = 0;
intro.dataset.mode = useIntro ? 'journey' : 'loading';

void room.decorReady.then(() => {
  assetsReady = true;
  $('intro-load-status').textContent = t('WELT BEREIT');
  if (waitingForAssets) showWelcome();
});
function leaveIntro() {
  fall?.dispose();
  fall = null;
  intro.hidden = true;
}
function showWelcome() {
  if (state !== 'intro' && state !== 'transition') return;
  if (!assetsReady) {
    waitingForAssets = true;
    return;
  }
  leaveIntro();
  waitingForAssets = false;
  flash.hidden = true;
  setFov(baseFov());
  welcome.hidden = false;
  state = 'welcome';
}
function landInRoom() {
  leaveIntro();
  state = 'transition';
  gsap.to(flash, {
    opacity: 0,
    duration: 0.6,
    onComplete: () => {
      flash.hidden = true;
    },
  });
  camera.position.set(0, 4.65, 2.8);
  pitch = -0.24;
  setFov(98);
  turnView(yaw, 0, 1.9, 'power2.out');
  gsap.to(camera, {
    fov: baseFov(),
    duration: 1.9,
    ease: 'power2.out',
    onUpdate: () => camera.updateProjectionMatrix(),
  });
  gsap
    .timeline({ onComplete: showWelcome })
    .to(camera.position, { y: 0.45, duration: 0.7, ease: 'power3.in' })
    .to(camera.position, { y: 0.38, duration: 0.13, ease: 'power2.out' })
    .to(camera.position, { y: eyeHeight, duration: 1.05, ease: 'power2.inOut' });
}
function renderIntro(elapsed: number, time: number) {
  if (waitingForAssets || !fall) return;
  introTime += Math.min(elapsed, 0.12);
  const progress = Math.min(assetsReady ? 1 : 0.88, introTime / 6.2);
  if (progress > 0.87) {
    flash.hidden = false;
    flash.style.opacity = String(THREE.MathUtils.clamp((progress - 0.87) / 0.13, 0, 1));
  }
  fall.render(room.renderer, progress, time, room.scene, assetsReady);
  if (progress >= 1) landInRoom();
}
$('skip').addEventListener('click', () => {
  if (!assetsReady) intro.dataset.mode = 'loading';
  showWelcome();
});
if (returning) {
  intro.hidden = true;
  state = 'playing';
  hud.hidden = false;
} else if (!useIntro || (window as IntroWindow).__worldIntroSkip) showWelcome();

// ---- Menu and settings ----

function lockPointer() {
  if (touch || document.pointerLockElement === canvas) return;
  // Browsers reject a lock requested too soon after leaving it; the next click retries.
  try {
    const request = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
    request?.catch?.(() => {});
  } catch {
    /* Ignored. */
  }
}
function begin() {
  welcome.hidden = true;
  settings.hidden = true;
  hud.hidden = false;
  sounds.tone(330);
  state = 'playing';
  lockPointer();
}
function openMenu() {
  state = 'panel';
  releaseControls();
  walker.velocity.set(0, 0);
  document.exitPointerLock?.();
  settings.hidden = false;
}
const tutorial = new TouchTutorial(hud);
let tutorialPending = touch;
$('start').addEventListener('click', begin);
$('resume').addEventListener('click', begin);
$('tutorial-restart').addEventListener('click', () => {
  begin();
  tutorial.start();
});
$('settings-open').addEventListener('click', openMenu);
document.addEventListener('pointerlockchange', () => {
  if (!touch && state === 'playing' && document.pointerLockElement !== canvas) openMenu();
});

const quality = $<HTMLSelectElement>('quality');
quality.value = touch ? 'performance' : 'high';
room.setQuality(quality.value);
quality.addEventListener('change', () => room.setQuality(quality.value));

const sensitivityInput = $<HTMLInputElement>('sensitivity');
const storedSensitivity = Number(readSetting('world-sensitivity'));
let sensitivity = storedSensitivity >= 0.4 && storedSensitivity <= 2.2 ? storedSensitivity : 1;
sensitivityInput.value = String(sensitivity);
sensitivityInput.addEventListener('input', () => {
  sensitivity = Number(sensitivityInput.value) || 1;
  saveSetting('world-sensitivity', String(sensitivity));
});
$('sound-toggle').addEventListener('click', () => {
  sounds.muted = !sounds.muted;
  $('sound-toggle').textContent = t(sounds.muted ? 'Ton: aus' : 'Ton: an');
});

// ---- Looking around ----

function lookBy(dx: number, dy: number, speed: number, limit = 1.25) {
  yaw -= dx * speed;
  pitch = THREE.MathUtils.clamp(pitch - dy * speed, -limit, limit);
}
function turnView(toYaw: number, toPitch: number, duration: number, ease = 'power2.inOut') {
  const view = { yaw, pitch };
  const shortestYaw = yaw + Math.atan2(Math.sin(toYaw - yaw), Math.cos(toYaw - yaw));
  gsap.to(view, {
    yaw: shortestYaw,
    pitch: toPitch,
    duration,
    ease,
    onUpdate: () => {
      yaw = view.yaw;
      pitch = view.pitch;
    },
  });
}
document.addEventListener('mousemove', (event) => {
  if (state === 'playing' && document.pointerLockElement === canvas)
    lookBy(event.movementX, event.movementY, 0.0022 * sensitivity);
});

// The finger that looks around is tracked by id, so the other thumb can steer at the same time.
let lookPointer: { id: number; x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (event) => {
  if (state === 'seated' || (state === 'playing' && touch)) {
    if (lookPointer) return;
    lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  } else if (state === 'playing') {
    if (document.pointerLockElement === canvas) interact();
    else lockPointer();
  }
});
canvas.addEventListener('pointermove', (event) => {
  if (lookPointer?.id !== event.pointerId) return;
  const dx = event.clientX - lookPointer.x,
    dy = event.clientY - lookPointer.y;
  if (state === 'seated') lookBy(dx, dy, 0.006, 1);
  else if (state === 'playing' && touch) lookBy(dx, dy, 0.006 * sensitivity);
  else return;
  lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
for (const name of ['pointerup', 'pointercancel'] as const)
  window.addEventListener(name, (event) => {
    if (lookPointer?.id === event.pointerId) lookPointer = null;
  });

// ---- Moving ----

function jump() {
  if (state === 'playing') walker.jump();
}
// Phones send no click for a second finger, so jumping while walking needs pointerdown.
$('jump').addEventListener('pointerdown', (event) => {
  event.preventDefault();
  jump();
});
$('jump').addEventListener('click', (event) => {
  if (event.detail === 0) jump();
});
window.addEventListener('keydown', (event) => {
  if (state === 'seated' && ['KeyE', 'Space', 'Escape'].includes(event.code)) {
    event.preventDefault();
    standUp();
    return;
  }
  if (state !== 'playing') return;
  if (event.code === 'Space') {
    // Without the pointer lock, Space still presses the focused button.
    if (document.pointerLockElement !== canvas && (event.target as HTMLElement)?.closest('button')) return;
    event.preventDefault();
    if (!event.repeat) jump();
  } else if (event.code === 'KeyE') {
    event.preventDefault();
    if (!event.repeat) interact();
  } else if (event.code === 'Escape') {
    event.preventDefault();
    openMenu();
  } else {
    if (event.code.startsWith('Arrow')) event.preventDefault();
    keys.add(event.code);
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', releaseControls);

function move(dt: number, time: number) {
  const pressed = (...codes: string[]) => Number(codes.some((code) => keys.has(code)));
  const forward = pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown') + joystick.y;
  const side = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + joystick.x;
  const sprinting = forward > 0 && pressed('ShiftLeft', 'ShiftRight') > 0;
  walker.update(dt, time, yaw, { forward, side, running: sprinting || joystick.running });
  const { x, z } = camera.position,
    { velocity, jumpHeight } = walker;
  if (room.life.updateBall(dt, x, z, velocity.x, velocity.y, jumpHeight, collides)) sounds.tone(110, 0.06);
  if (!reduced) room.life.updateChair(dt, room.chair, room.chairTop, x, z, velocity.x, velocity.y);
}

// ---- Stations, lamps and the sofa ----

let nearest: StationId | null = null,
  aimedLamp = -1;
const sofaReturn = { position: new THREE.Vector3(), yaw: 0, pitch: 0 };

function nearestObject() {
  const { x, z } = camera.position;
  return roomObjects
    .map((object) => {
      // Measure from the locker and its open door.
      const distance =
        object.id === 'football'
          ? Math.hypot(Math.max(4.67 - x, 0, x - 6), Math.max(Math.abs(z) - 1.8, 0))
          : Math.hypot(x - object.x, z - object.z);
      return { ...object, distance };
    })
    .filter((object) => object.distance < object.radius)
    .sort((a, b) => a.distance - b.distance)[0];
}
function updateInteraction() {
  const station = nearestObject();
  // Looking straight at a lamp takes priority over the station nearby.
  aimedLamp = room.lamps.aimedAt(camera);
  nearest = aimedLamp >= 0 ? null : station?.id || null;
  const lampLabel = aimedLamp >= 0 && (room.lamps.isOn(aimedLamp) ? 'Licht ausschalten' : 'Licht einschalten');
  const label = lampLabel || station?.label;
  interaction.hidden = !label;
  if (label) interaction.textContent = (touch ? '' : '[ E ]  ') + t(label);
}
function interact() {
  if (state !== 'playing') return;
  if (aimedLamp >= 0) {
    room.lamps.toggle(aimedLamp);
    sounds.tone(room.lamps.isOn(aimedLamp) ? 300 : 220, 0.05);
    return;
  }
  if (!nearest) return;
  sounds.tone(420);
  if (nearest === 'desk') openPortfolio();
  else if (nearest === 'sofa') sitDown();
  else
    location.href = { football: 'https://pozitunu.cyon.site/', beats: '/beatmanager/', board: '/whiteboard/' }[nearest];
}
interaction.addEventListener('click', interact);

function openPortfolio() {
  state = 'transition';
  hud.hidden = true;
  document.exitPointerLock?.();
  gsap.to(camera.position, {
    x: -0.25,
    y: 1.95,
    z: -4.75,
    duration: reduced ? 0 : 1.15,
    ease: 'power2.inOut',
    onComplete: () => {
      location.href = '/?mode=game';
    },
  });
}
function sitDown() {
  sofaReturn.position.copy(camera.position).setY(eyeHeight);
  sofaReturn.yaw = yaw;
  sofaReturn.pitch = pitch;
  state = 'transition';
  walker.reset();
  releaseControls();
  hud.hidden = true;
  document.exitPointerLock?.();
  const duration = reduced ? 0 : 0.65;
  gsap.to(camera.position, { x: 3.55, z: 5.24, duration, ease: 'power2.inOut' });
  turnView(0, 0, duration);
  gsap
    .timeline({
      onComplete: () => {
        state = 'seated';
        $('sofa-ui').hidden = false;
      },
    })
    .to(camera.position, { y: 1.22, duration, ease: 'power2.inOut' })
    .to(camera.position, { y: 1.4, duration: reduced ? 0 : 0.22, ease: 'power2.out' });
}
function standUp() {
  if (state !== 'seated') return;
  state = 'transition';
  $('sofa-ui').hidden = true;
  releaseControls();
  lockPointer();
  const { position } = sofaReturn,
    duration = reduced ? 0 : 0.68;
  gsap.to(camera.position, { x: position.x, z: position.z, duration, ease: 'power2.inOut' });
  turnView(sofaReturn.yaw, sofaReturn.pitch, duration);
  gsap
    .timeline({
      onComplete: () => {
        state = 'playing';
        hud.hidden = false;
        nearest = null;
      },
    })
    .to(camera.position, { y: 1.45, duration: reduced ? 0 : 0.28, ease: 'power2.out' })
    .to(camera.position, { y: position.y, duration: reduced ? 0 : 0.4, ease: 'power2.inOut' });
}
$('sofa-stand').addEventListener('click', standUp);

// ---- Frame loop ----

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getDelta(),
    dt = Math.min(elapsed, 0.05),
    time = clock.elapsedTime;
  if (state === 'intro' && fall) {
    renderIntro(elapsed, time);
    return;
  }
  if (state === 'playing') {
    move(dt, time);
    updateInteraction();
    if (tutorialPending) {
      tutorialPending = false;
      tutorial.startOnFirstVisit();
    }
    const { x, z } = camera.position;
    tutorial.update(dt, x, z, yaw, walker.jumpHeight > 0, !interaction.hidden);
  }
  room.update(dt, time, state === 'playing' ? nearest : null, !reduced);
  camera.rotation.set(pitch, yaw, 0);
  room.render();
}
window.addEventListener('resize', () => {
  room.resize();
  fall?.resize();
  if (state !== 'intro' && state !== 'transition') setFov(baseFov());
});
animate();
