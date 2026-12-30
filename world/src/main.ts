import { translateDocument, t } from '../../i18n.js';
translateDocument();
import { gsap } from 'gsap';
import * as THREE from 'three';
import { Room } from './room';
import { FallScene } from './fall';
import { loadWorldModels } from './assets';
import { roomObjects, type StationId } from './data';
import { isOnRug } from './life';
import { Joystick } from './joystick';
import { TouchTutorial } from './tutorial';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('world');
const intro = $('intro'),
  welcome = $('welcome'),
  hud = $('hud'),
  settings = $('settings');
const interaction = $<HTMLButtonElement>('interact');
const beatAudio = $<HTMLAudioElement>('beat-audio');
const query = new URLSearchParams(location.search);
const touch = matchMedia('(pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const returning = Boolean((window as Window & { __worldReturning?: boolean }).__worldReturning);
const routePart = location.pathname.split('/').filter(Boolean).pop();
if (routePart === 'beats') location.replace('/beatmanager/');
const directStation: 'beats' | 'board' | null =
  routePart === 'beats' || routePart === 'beatmanager'
    ? 'beats'
    : routePart === 'projects' || routePart === 'whiteboard'
      ? 'board'
      : null;
let room: Room;
try {
  room = new Room(canvas);
} catch (error) {
  console.error(error);
  intro.hidden = true;
  $('error').hidden = false;
  throw error;
}
room.camera.position.set(0, 1.65, query.get('spawn') === 'desk' || directStation ? -0.3 : 2.8);
room.camera.rotation.order = 'YXZ';
// Portrait screens keep a comfortable horizontal field of view instead of a narrow tunnel.
function baseFov() {
  const aspect = room.camera.aspect;
  return aspect >= 1 ? 75 : Math.min(88, (2 * Math.atan(Math.tan((36 * Math.PI) / 180) / aspect) * 180) / Math.PI);
}
room.camera.fov = baseFov();
room.camera.updateProjectionMatrix();
type State = 'intro' | 'welcome' | 'playing' | 'panel' | 'station' | 'seated' | 'transition';
let state: State = 'intro',
  assetsReady = false,
  waitingForAssets = false;
const useIntro = !returning && !directStation && query.get('spawn') !== 'desk' && !reduced;
intro.dataset.mode = useIntro ? 'journey' : 'loading';
const fall = useIntro ? new FallScene() : null;
let fallReleased = false;
function releaseIntro() {
  if (fall && !fallReleased) {
    fall.dispose();
    fallReleased = true;
  }
}
let introTime = 0,
  introProgress = 0,
  firstEntry = true;
let yaw = 0,
  pitch = 0,
  nearest: StationId | null = null,
  muted = false,
  aimedLamp = -1;
let activeStation: 'beats' | 'board' | null = null;
const stationReturn = { position: new THREE.Vector3(), yaw: 0, pitch: 0, fov: 75 };
const sofaReturn = { position: new THREE.Vector3(), yaw: 0, pitch: 0, fov: 75 };
const keys = new Set<string>(),
  joystick = new Joystick($('joystick'));
const tutorial = new TouchTutorial(hud);
let tutorialReady = touch;
const clock = new THREE.Clock(),
  raycaster = new THREE.Raycaster();
let lastStep = 0;
const eyeHeight = 1.65,
  jumpGravity = 14.4;
const walkSpeed = 2.7,
  sprintSpeed = 4.4;
let jumpHeight = 0,
  jumpVelocity = 0,
  landingDip = 0,
  walkPhase = 0,
  walkAmount = 0;
const velocity = new THREE.Vector2();
function resetMovementAnimation() {
  jumpHeight = 0;
  jumpVelocity = 0;
  landingDip = 0;
  walkPhase = 0;
  walkAmount = 0;
  velocity.set(0, 0);
}
function jump() {
  if (state !== 'playing' || jumpHeight > 0 || jumpVelocity !== 0) return;
  jumpVelocity = reduced ? 2.6 : 4.2;
}
let audioContext: AudioContext | null = null;

void Promise.all([loadWorldModels(room, () => {}), room.decorReady])
  .then(() => {
    assetsReady = true;
    $('intro-load-status').textContent = t('WELT BEREIT');
    if (waitingForAssets) showWelcome();
  })
  .catch((error) => {
    console.warn('Modelle konnten nicht vollständig geladen werden.', error);
    assetsReady = true;
    $('intro-load-status').textContent = t('WELT BEREIT');
    if (waitingForAssets) showWelcome();
  });
function tone(frequency = 260, duration = 0.09) {
  if (muted) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === 'suspended') void audioContext.resume();
    const oscillator = audioContext.createOscillator(),
      gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch {
    /* Audio is optional. */
  }
}
// A soft thud on the rug, a brighter knock on the wooden floor.
let stepNoise: AudioBuffer | null = null;
function footstep(onRug: boolean) {
  if (muted) return;
  try {
    audioContext ||= new AudioContext();
    if (audioContext.state === 'suspended') void audioContext.resume();
    if (!stepNoise) {
      stepNoise = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * 0.16), audioContext.sampleRate);
      const data = stepNoise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const now = audioContext.currentTime,
      length = onRug ? 0.14 : 0.07;
    const source = audioContext.createBufferSource(),
      filter = audioContext.createBiquadFilter(),
      gain = audioContext.createGain();
    source.buffer = stepNoise;
    source.playbackRate.value = 0.9 + Math.random() * 0.2;
    filter.type = 'lowpass';
    filter.frequency.value = onRug ? 240 : 950;
    gain.gain.setValueAtTime(onRug ? 0.05 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    source.start(now);
    source.stop(now + length);
  } catch {
    /* Audio is optional. */
  }
}
function showWelcome() {
  if (state !== 'intro' && state !== 'transition') return;
  if (!assetsReady) {
    waitingForAssets = true;
    return;
  }
  releaseIntro();
  waitingForAssets = false;
  intro.hidden = true;
  $('portal-flash').hidden = true;
  room.camera.fov = baseFov();
  room.camera.updateProjectionMatrix();
  if (directStation && firstEntry) {
    firstEntry = false;
    welcome.hidden = true;
    state = 'playing';
    enterStation(directStation);
    return;
  }
  welcome.hidden = false;
  state = 'welcome';
}
function landInRoom() {
  if (state !== 'intro') return;
  releaseIntro();
  intro.hidden = true;
  state = 'transition';
  const flash = $('portal-flash');
  gsap.to(flash, {
    opacity: 0,
    duration: 0.6,
    onComplete: () => {
      flash.hidden = true;
    },
  });
  room.camera.position.set(0, 4.65, 2.8);
  room.camera.fov = 98;
  room.camera.updateProjectionMatrix();
  pitch = -0.24;
  const look = { pitch: -0.24 };
  gsap.to(look, {
    pitch: 0,
    duration: 1.9,
    ease: 'power2.out',
    onUpdate: () => {
      pitch = look.pitch;
    },
  });
  gsap.to(room.camera, {
    fov: baseFov(),
    duration: 1.9,
    ease: 'power2.out',
    onUpdate: () => room.camera.updateProjectionMatrix(),
  });
  gsap
    .timeline({ onComplete: showWelcome })
    .to(room.camera.position, { y: 0.45, duration: 0.7, ease: 'power3.in' })
    .to(room.camera.position, { y: 0.38, duration: 0.13, ease: 'power2.out' })
    .to(room.camera.position, { y: 1.65, duration: 1.05, ease: 'power2.inOut' });
}
if (returning && !directStation) {
  intro.hidden = true;
  firstEntry = false;
  state = 'playing';
  hud.hidden = false;
} else if (!useIntro) showWelcome();
$('skip').addEventListener('click', () => {
  if (!assetsReady) intro.dataset.mode = 'loading';
  showWelcome();
});
if ((window as Window & { __worldIntroSkip?: boolean }).__worldIntroSkip) showWelcome();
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
  tone(330);
  if (firstEntry && directStation) {
    firstEntry = false;
    state = 'playing';
    enterStation(directStation);
    return;
  }
  firstEntry = false;
  state = 'playing';
  hud.hidden = false;
  lockPointer();
}
$('start').addEventListener('click', begin);
$('resume').addEventListener('click', begin);
$('tutorial-restart').addEventListener('click', () => {
  begin();
  tutorial.start();
});
function openPanel() {
  state = 'panel';
  keys.clear();
  joystick.reset();
  velocity.set(0, 0);
  document.exitPointerLock?.();
  settings.hidden = false;
}
$('settings-open').addEventListener('click', openPanel);
document.addEventListener('pointerlockchange', () => {
  if (!touch && state === 'playing' && document.pointerLockElement !== canvas) openPanel();
});
document.addEventListener('mousemove', (event) => {
  if (state !== 'playing' || document.pointerLockElement !== canvas) return;
  const speed = 0.0022 * sensitivity;
  yaw -= event.movementX * speed;
  pitch = THREE.MathUtils.clamp(pitch - event.movementY * speed, -1.25, 1.25);
});
function stationHit(event: PointerEvent) {
  if (state !== 'station' || !activeStation) return;
  const bounds = canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -(((event.clientY - bounds.top) / bounds.height) * 2 - 1),
  );
  room.camera.rotation.set(pitch, yaw, 0);
  room.camera.updateMatrixWorld();
  raycaster.setFromCamera(pointer, room.camera);
  const target = activeStation === 'beats' ? room.beats : room.board;
  const hit = raycaster.intersectObject(target.view.screen)[0];
  if (hit?.uv) target.click(hit.uv);
}
function tweenView(to: { position: THREE.Vector3; yaw: number; pitch: number; fov: number }, done: () => void) {
  const view = { yaw, pitch, fov: room.camera.fov };
  const shortest = yaw + Math.atan2(Math.sin(to.yaw - yaw), Math.cos(to.yaw - yaw));
  const duration = reduced ? 0 : 1.0;
  gsap.to(room.camera.position, {
    x: to.position.x,
    y: to.position.y,
    z: to.position.z,
    duration,
    ease: 'power2.inOut',
  });
  gsap.to(view, {
    yaw: shortest,
    pitch: to.pitch,
    fov: to.fov,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      yaw = view.yaw;
      pitch = view.pitch;
      room.camera.rotation.set(pitch, yaw, 0);
      room.camera.fov = view.fov;
      room.camera.updateProjectionMatrix();
    },
    onComplete: done,
  });
}
function stationTarget(which: 'beats' | 'board') {
  const horizontal = 2 * Math.tan((55 * Math.PI) / 360) * room.camera.aspect * (touch ? 0.9 : 0.78);
  const beatDistance = Math.max(1.45, 1.65 / horizontal);
  const boardDistance = Math.max(2.0, (3.1 / horizontal) * (touch ? 0.75 : 1));
  return which === 'beats'
    ? { position: new THREE.Vector3(-4.819 + beatDistance, 1.88, 0), yaw: Math.PI / 2, pitch: 0, fov: 55 }
    : { position: new THREE.Vector3(0, 2.2, 6.099 - boardDistance), yaw: Math.PI, pitch: 0, fov: 55 };
}
function enterStation(which: 'beats' | 'board') {
  if (which === 'board') {
    location.href = '/whiteboard/';
    return;
  }
  stationReturn.position.copy(room.camera.position);
  stationReturn.position.y = eyeHeight;
  stationReturn.yaw = yaw;
  stationReturn.pitch = pitch;
  stationReturn.fov = room.camera.fov;
  resetMovementAnimation();
  activeStation = which;
  state = 'transition';
  room.focusMode = true;
  keys.clear();
  joystick.reset();
  hud.hidden = true;
  document.exitPointerLock?.();
  const target = stationTarget(which);
  tweenView(target, () => {
    state = 'station';
    $('station-ui').hidden = false;
    $('station-actions').hidden = false;
    $('station-label').textContent = t(which === 'beats' ? 'BEAT-STATION' : 'PROJEKTBOARD');
    $('beat-play-action').hidden = which !== 'beats';
    $('beat-file-action').hidden = which !== 'beats';
    $('board-add-action').hidden = which !== 'board';
    $('board-open').hidden = which !== 'board';
    if (which === 'beats') room.beats.draw();
    else room.board.draw();
  });
}
function closeStation() {
  if (!activeStation) return;
  state = 'transition';
  $('station-ui').hidden = true;
  $('station-actions').hidden = true;
  room.board.editing = false;
  $<HTMLInputElement>('project-input').blur();
  activeStation = null;
  lockPointer();
  tweenView(
    { position: stationReturn.position, yaw: stationReturn.yaw, pitch: stationReturn.pitch, fov: stationReturn.fov },
    () => {
      room.focusMode = false;
      state = 'playing';
      hud.hidden = false;
    },
  );
}
$('station-back').addEventListener('click', closeStation);
$('beat-play-action').addEventListener('click', () => room.beats.play());
$('beat-file-action').addEventListener('click', () => $<HTMLInputElement>('beat-upload').click());
$('board-add-action').addEventListener('click', () => room.board.beginEdit());

// The finger that looks around is tracked by id, so the other thumb can steer at the same time.
let lastTouch: { id: number; x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (event) => {
  if (state === 'seated') {
    if (lastTouch) return;
    lastTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    return;
  }
  if (state === 'station') {
    event.preventDefault();
    stationHit(event);
    return;
  }
  if (state !== 'playing') return;
  if (touch) {
    if (!lastTouch) {
      lastTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    }
  } else if (document.pointerLockElement === canvas) interact();
  else lockPointer();
});
canvas.addEventListener('pointermove', (event) => {
  if (lastTouch && lastTouch.id !== event.pointerId) return;
  if (state === 'seated' && lastTouch) {
    yaw -= (event.clientX - lastTouch.x) * 0.006;
    pitch = THREE.MathUtils.clamp(pitch - (event.clientY - lastTouch.y) * 0.006, -1.0, 1.0);
    lastTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
    return;
  }
  if (!touch || !lastTouch || state !== 'playing') return;
  yaw -= (event.clientX - lastTouch.x) * 0.006 * sensitivity;
  pitch = THREE.MathUtils.clamp(pitch - (event.clientY - lastTouch.y) * 0.006 * sensitivity, -1.25, 1.25);
  lastTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
for (const name of ['pointerup', 'pointercancel'] as const)
  window.addEventListener(name, (event) => {
    if (lastTouch?.id === event.pointerId) lastTouch = null;
  });
// Phones send no click for a second finger, so jumping while walking needs pointerdown.
$('jump').addEventListener('pointerdown', (event) => {
  event.preventDefault();
  jump();
});
$('jump').addEventListener('click', (event) => {
  if (event.detail === 0) jump();
});
window.addEventListener('keydown', (event) => {
  if (state === 'seated') {
    if (['KeyE', 'Space', 'Escape'].includes(event.code)) {
      event.preventDefault();
      standUp();
    }
    return;
  }
  if (state === 'station') {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeStation();
      return;
    }
    if (activeStation === 'beats') {
      if (event.code === 'Space') {
        event.preventDefault();
        room.beats.play();
      }
      if (event.code === 'ArrowLeft') {
        event.preventDefault();
        room.beats.step(-1);
      }
      if (event.code === 'ArrowRight') {
        event.preventDefault();
        room.beats.step(1);
      }
      if (event.code === 'KeyF') {
        event.preventDefault();
        $<HTMLInputElement>('beat-upload').click();
      }
    } else if (activeStation === 'board' && event.code === 'KeyN' && !room.board.editing) {
      event.preventDefault();
      room.board.beginEdit();
    }
    return;
  }
  if (state !== 'playing') return;
  if (event.code === 'Space') {
    if (document.pointerLockElement !== canvas && (event.target as HTMLElement)?.closest('button')) return;
    event.preventDefault();
    if (!event.repeat) jump();
    return;
  }
  if (event.code === 'KeyE') {
    event.preventDefault();
    if (!event.repeat) interact();
  }
  if (event.code === 'Escape') {
    event.preventDefault();
    openPanel();
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  joystick.reset();
});
interaction.addEventListener('click', interact);
function interact() {
  if (state !== 'playing') return;
  if (aimedLamp >= 0) {
    room.lamps.toggle(aimedLamp);
    tone(room.lamps.isOn(aimedLamp) ? 300 : 220, 0.05);
    return;
  }
  if (!nearest) return;
  tone(420);
  if (nearest === 'desk') {
    state = 'transition';
    document.exitPointerLock?.();
    hud.hidden = true;
    const destination = new URL('/', location.origin);
    destination.searchParams.set('mode', 'game');
    gsap.to(room.camera.position, {
      x: -0.25,
      y: 1.95,
      z: -4.75,
      duration: reduced ? 0 : 1.15,
      ease: 'power2.inOut',
      onComplete: () => {
        location.href = destination.href;
      },
    });
  } else if (nearest === 'football') location.href = 'https://pozitunu.cyon.site/';
  else if (nearest === 'beats') location.href = '/beatmanager/';
  else if (nearest === 'sofa') sitDown();
  else enterStation(nearest);
}
function sitDown() {
  if (state !== 'playing') return;
  sofaReturn.position.copy(room.camera.position);
  sofaReturn.position.y = eyeHeight;
  sofaReturn.yaw = yaw;
  sofaReturn.pitch = pitch;
  sofaReturn.fov = room.camera.fov;
  resetMovementAnimation();
  state = 'transition';
  keys.clear();
  joystick.reset();
  hud.hidden = true;
  document.exitPointerLock?.();
  const duration = reduced ? 0 : 0.65,
    view = { yaw, pitch };
  const facing = yaw + Math.atan2(Math.sin(-yaw), Math.cos(-yaw));
  gsap.to(room.camera.position, { x: 3.55, z: 5.24, duration, ease: 'power2.inOut' });
  gsap.to(view, {
    yaw: facing,
    pitch: 0,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      yaw = view.yaw;
      pitch = view.pitch;
    },
  });
  gsap
    .timeline({
      onComplete: () => {
        state = 'seated';
        $('sofa-ui').hidden = false;
      },
    })
    .to(room.camera.position, { y: 1.22, duration, ease: 'power2.inOut' })
    .to(room.camera.position, { y: 1.4, duration: reduced ? 0 : 0.22, ease: 'power2.out' });
}
function standUp() {
  if (state !== 'seated') return;
  state = 'transition';
  $('sofa-ui').hidden = true;
  keys.clear();
  joystick.reset();
  lockPointer();
  const duration = reduced ? 0 : 0.68,
    view = { yaw, pitch };
  const facing = yaw + Math.atan2(Math.sin(sofaReturn.yaw - yaw), Math.cos(sofaReturn.yaw - yaw));
  gsap.to(room.camera.position, { x: sofaReturn.position.x, z: sofaReturn.position.z, duration, ease: 'power2.inOut' });
  gsap.to(view, {
    yaw: facing,
    pitch: sofaReturn.pitch,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      yaw = view.yaw;
      pitch = view.pitch;
    },
  });
  gsap
    .timeline({
      onComplete: () => {
        state = 'playing';
        hud.hidden = false;
        nearest = null;
      },
    })
    .to(room.camera.position, { y: 1.45, duration: reduced ? 0 : 0.28, ease: 'power2.out' })
    .to(room.camera.position, { y: sofaReturn.position.y, duration: reduced ? 0 : 0.4, ease: 'power2.inOut' });
}
$('sofa-stand').addEventListener('click', standUp);
const quality = $<HTMLSelectElement>('quality');
quality.value = touch ? 'performance' : 'high';
room.setQuality(quality.value);
quality.addEventListener('change', () => room.setQuality(quality.value));
const sensitivityInput = $<HTMLInputElement>('sensitivity');
let sensitivity = 1;
try {
  const stored = Number(localStorage.getItem('world-sensitivity'));
  if (stored >= 0.4 && stored <= 2.2) sensitivity = stored;
} catch {
  /* Storage is optional. */
}
sensitivityInput.value = String(sensitivity);
sensitivityInput.addEventListener('input', () => {
  sensitivity = Number(sensitivityInput.value) || 1;
  try {
    localStorage.setItem('world-sensitivity', String(sensitivity));
  } catch {
    /* Storage is optional. */
  }
});
$('sound-toggle').addEventListener('click', () => {
  muted = !muted;
  beatAudio.muted = muted;
  $('sound-toggle').textContent = t(muted ? 'Ton: aus' : 'Ton: an');
});

function move(dt: number, time: number) {
  const forward =
    Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) + joystick.y;
  const side =
    Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + joystick.x;
  // Keys always give full speed; the stick also allows a slow walk.
  const length = Math.max(1, Math.hypot(forward, side));
  const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = (sprinting && forward > 0) || joystick.running ? sprintSpeed : walkSpeed;
  // Ease into and out of motion; slightly faster braking than accelerating feels responsive.
  const targetX = ((-Math.sin(yaw) * forward + Math.cos(yaw) * side) / length) * speed;
  const targetZ = ((-Math.cos(yaw) * forward - Math.sin(yaw) * side) / length) * speed;
  const rate = reduced ? 30 : forward || side ? 9 : 12;
  velocity.x = THREE.MathUtils.damp(velocity.x, targetX, rate, dt);
  velocity.y = THREE.MathUtils.damp(velocity.y, targetZ, rate, dt);
  const dx = velocity.x * dt,
    dz = velocity.y * dt;
  const collides = (x: number, z: number) =>
    Math.abs(x) > 5.85 ||
    Math.abs(z) > 6.05 ||
    (Math.abs(x) < 2.55 && z < -2.6) ||
    (x < -4.35 && z > -1.8 && z < 1.8) ||
    (x > 4.48 && Math.abs(z) < 1.98) ||
    (x < -4.88 && z > 2.5 && z < 5.5) ||
    (x > 1.78 && x < 5.32 && z > 4.75) ||
    Math.hypot(x - 5.15, z + 4.7) < 0.78 ||
    Math.hypot(x + 5.15, z + 4.75) < 0.78 ||
    Math.hypot(x - 5.6, z - 5.85) < 0.5 ||
    Math.hypot(x - 0.95, z + 2.75) < 0.5;
  const p = room.camera.position;
  const oldX = p.x,
    oldZ = p.z;
  if (!collides(p.x + dx, p.z)) p.x += dx;
  else velocity.x = 0;
  if (!collides(p.x, p.z + dz)) p.z += dz;
  else velocity.y = 0;
  if (room.life.updateBall(dt, p.x, p.z, velocity.x, velocity.y, jumpHeight, collides)) tone(110, 0.06);
  if (!reduced) room.life.updateChair(dt, room.chair, room.chairTop, p.x, p.z, velocity.x, velocity.y);
  const stepDistance = Math.hypot(p.x - oldX, p.z - oldZ);
  const moving = stepDistance > dt * 0.6;
  if (jumpVelocity !== 0 || jumpHeight > 0) {
    jumpHeight += jumpVelocity * dt - 0.5 * jumpGravity * dt * dt;
    jumpVelocity -= jumpGravity * dt;
    if (jumpHeight <= 0) {
      jumpHeight = 0;
      jumpVelocity = 0;
      landingDip = reduced ? 0 : 0.045;
      tone(85, 0.045);
    }
  }
  landingDip = THREE.MathUtils.damp(landingDip, 0, 12, dt);
  const walking = moving && jumpHeight === 0 && jumpVelocity === 0 && !reduced;
  walkAmount = THREE.MathUtils.damp(walkAmount, walking ? 1 : 0, 10, dt);
  if (walking) walkPhase += (stepDistance / walkSpeed) * 10;
  p.y = eyeHeight + jumpHeight - landingDip + Math.sin(walkPhase) * 0.025 * walkAmount;
  const stepInterval = (0.48 * walkSpeed) / Math.max(stepDistance / dt, walkSpeed * 0.5);
  if (moving && jumpHeight === 0 && jumpVelocity === 0 && time - lastStep > stepInterval) {
    footstep(isOnRug(p.x, p.z));
    lastStep = time;
  }
}
function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getDelta(),
    dt = Math.min(elapsed, 0.05),
    time = clock.elapsedTime;
  if (state === 'intro' && fall) {
    if (waitingForAssets) return;
    introTime += Math.min(elapsed, 0.12);
    introProgress = Math.min(assetsReady ? 1 : 0.88, introTime / 6.2);
    const flash = $('portal-flash');
    if (introProgress > 0.87) {
      flash.hidden = false;
      flash.style.opacity = String(THREE.MathUtils.clamp((introProgress - 0.87) / 0.13, 0, 1));
    }
    fall.render(room.renderer, introProgress, time, room.scene, assetsReady);
    if (introProgress >= 1 && assetsReady) landInRoom();
    return;
  }
  if (state === 'playing') {
    move(dt, time);
    const candidate = roomObjects
      .map((object) => {
        const { x, z } = room.camera.position;
        // Measure from the locker and its open door.
        const distance =
          object.id === 'football'
            ? Math.hypot(Math.max(4.67 - x, 0, x - 6), Math.max(Math.abs(z) - 1.8, 0))
            : Math.hypot(x - object.x, z - object.z);
        return { ...object, distance };
      })
      .filter((object) => object.distance < object.radius)
      .sort((a, b) => a.distance - b.distance)[0];
    // Looking straight at a lamp takes priority over the station nearby.
    aimedLamp = room.lamps.aimedAt(room.camera);
    nearest = aimedLamp >= 0 ? null : candidate?.id || null;
    const label =
      aimedLamp >= 0 ? (room.lamps.isOn(aimedLamp) ? 'Licht ausschalten' : 'Licht einschalten') : candidate?.label;
    interaction.hidden = !label;
    if (label) interaction.textContent = (touch ? '' : '[ E ]  ') + t(label);
    if (tutorialReady) {
      tutorialReady = false;
      tutorial.startOnFirstVisit();
    }
    tutorial.update(dt, room.camera.position.x, room.camera.position.z, yaw, jumpHeight > 0, !!label);
  }
  room.update(dt, time, state === 'playing' ? nearest : null, state !== 'station' && !room.focusMode, !reduced);
  room.camera.rotation.set(pitch, yaw, 0);
  room.render();
}
window.addEventListener('resize', () => {
  room.resize();
  fall?.resize();
  if (['playing', 'welcome', 'panel', 'seated'].includes(state)) {
    room.camera.fov = baseFov();
    room.camera.updateProjectionMatrix();
  }
  if (state === 'station' && activeStation) {
    const target = stationTarget(activeStation);
    room.camera.position.copy(target.position);
    yaw = target.yaw;
    pitch = target.pitch;
    room.camera.fov = target.fov;
    room.camera.updateProjectionMatrix();
  }
});
animate();
