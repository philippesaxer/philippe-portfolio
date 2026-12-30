import { translateDocument, t, format } from '../i18n.js';
translateDocument();
import * as THREE from 'three';
import { beats } from '../world/src/data';
import { createMusicStudio, type StudioAction } from '../world/src/music-studio';
import { pianoNotes, drumPads, noteName } from '../world/src/midi';
import { StudioInstrument } from './instrument';
import { createAcousticWall } from '../world/src/atmosphere';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const audio = $<HTMLAudioElement>('audio'),
  play = $<HTMLButtonElement>('play');
const progress = $<HTMLInputElement>('progress'),
  volume = $<HTMLInputElement>('volume'),
  status = $('player-status');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let current = 0,
  studio: ReturnType<typeof createMusicStudio> | null = null;
let audioContext: AudioContext | null = null,
  analyser: AnalyserNode | null = null,
  frequency: Uint8Array | null = null;
let instrument: StudioInstrument | null = null,
  instrumentUntil = 0,
  heldCount = 0,
  activeStation = 0;
const controls = beats.map((beat, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = beat.title;
  button.addEventListener('click', () => (index === current ? toggle() : select(index, true)));
  $('accessible-tracks').append(button);
  return button;
});
function draw() {
  studio?.draw({
    index: current,
    playing: !audio.paused,
    elapsed: audio.currentTime || 0,
    duration: audio.duration || 0,
    compact: innerWidth < innerHeight,
  });
}
function update() {
  play.textContent = t(audio.paused ? 'Beat abspielen' : 'Beat pausieren');
  controls.forEach((button, index) => {
    if (index === current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  progress.value = String(
    Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round((audio.currentTime / audio.duration) * 1000) : 0,
  );
  draw();
}
function prepareAudio() {
  if (audioContext) return;
  try {
    audioContext = new AudioContext();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 128;
    const source = audioContext.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioContext.destination);
    frequency = new Uint8Array(analyser.frequencyBinCount);
  } catch (error) {
    console.warn('Audioanalyse nicht verfügbar:', error);
    audioContext = null;
    analyser = null;
  }
}
function getInstrument() {
  prepareAudio();
  if (!audioContext) {
    status.textContent = t('Das Instrument konnte nicht gestartet werden.');
    return null;
  }
  if (audioContext.state === 'suspended') void audioContext.resume().catch(() => {});
  if (!instrument) {
    instrument = new StudioInstrument(audioContext);
    instrument.setVolume(Number(volume.value) / 100);
  }
  return instrument;
}
function playNote(midi: number, object?: THREE.Object3D): (() => void) | null {
  const synth = getInstrument();
  if (!synth) return null;
  const release = synth.note(midi);
  heldCount++;
  instrumentUntil = performance.now() + 250;
  if (object) studio?.setPressed(object, true);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    release();
    heldCount = Math.max(0, heldCount - 1);
    if (object) studio?.setPressed(object, false);
    instrumentUntil = performance.now() + 250;
  };
}
function playPad(index: number, object?: THREE.Object3D): (() => void) | null {
  const synth = getInstrument();
  if (!synth) return null;
  synth.pad(index);
  instrumentUntil = performance.now() + 450;
  if (object) studio?.setPressed(object, true);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (object) studio?.setPressed(object, false);
  };
}
for (let note = pianoNotes[0]; note <= pianoNotes[pianoNotes.length - 1]; note++) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = noteName(note);
  button.setAttribute('aria-label', format('Ton {0}', noteName(note)));
  button.addEventListener('click', () => {
    const release = playNote(note, studio?.pianoKeys.get(note));
    if (release) setTimeout(release, 300);
  });
  $('accessible-piano').append(button);
}
drumPads.forEach((name, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', () => {
    const release = playPad(index, studio?.pads[index]);
    if (release) setTimeout(release, 120);
  });
  $('accessible-pads').append(button);
});
function start() {
  prepareAudio();
  if (audioContext?.state === 'suspended') void audioContext.resume().catch(() => {});
  void audio.play().catch(() => {
    status.textContent = t('Der Beat konnte nicht abgespielt werden. Bitte versuche es erneut.');
    update();
  });
}
function toggle() {
  if (audio.paused) start();
  else audio.pause();
}
function select(index: number, autoplay = false) {
  current = (index + beats.length) % beats.length;
  audio.src = beats[current].url;
  audio.load();
  status.textContent = format('{0} ausgewählt.', beats[current].title);
  update();
  if (autoplay) start();
}
function act(action: StudioAction) {
  if (action.kind === 'track') {
    if (action.index === current) toggle();
    else select(action.index, true);
  } else if (action.kind === 'toggle') toggle();
  else if (action.kind === 'previous') select(current - 1, !audio.paused);
  else if (action.kind === 'next') select(current + 1, !audio.paused);
  else if (action.kind === 'seek' && Number.isFinite(audio.duration))
    audio.currentTime = THREE.MathUtils.clamp(action.fraction, 0, 1) * audio.duration;
}
play.addEventListener('click', toggle);
$('previous').addEventListener('click', () => select(current - 1, !audio.paused));
$('next').addEventListener('click', () => select(current + 1, !audio.paused));
progress.addEventListener('input', () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0)
    audio.currentTime = (Number(progress.value) / 1000) * audio.duration;
});
volume.addEventListener('input', () => {
  audio.volume = Number(volume.value) / 100;
  instrument?.setVolume(Number(volume.value) / 100);
});
audio.volume = 0.8;
for (const name of ['play', 'pause', 'timeupdate', 'loadedmetadata', 'durationchange', 'emptied'])
  audio.addEventListener(name, update);
audio.addEventListener('error', () => {
  status.textContent = t('Dieser Beat konnte nicht geladen werden.');
});
audio.addEventListener('ended', () => select(current + 1, true));
select(0);

try {
  const canvas = $<HTMLCanvasElement>('studio-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x122018);
  scene.fog = new THREE.Fog(0x122018, 14, 28);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);
  scene.add(new THREE.HemisphereLight(0xe6f2dc, 0x172018, 1.7));
  const key = new THREE.DirectionalLight(0xffe1bb, 3.1);
  key.position.set(-3, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.1, far: 20 });
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const fill = new THREE.PointLight(0xb7e5b1, 28, 12, 2);
  fill.position.set(4, 3, -2);
  scene.add(fill);
  const rim = new THREE.PointLight(0xf7c992, 18, 9, 2);
  rim.position.set(-4, 2, -1);
  scene.add(rim);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0x18271d, roughness: 1 }),
  );
  floor.position.y = -1.02;
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  // Same acoustic panels and sign as the beat corner in the room, behind the speakers.
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 14),
    new THREE.MeshStandardMaterial({ color: 0x213a29, roughness: 0.9 }),
  );
  backWall.position.set(0, 5.98, -3.4);
  backWall.receiveShadow = true;
  scene.add(backWall);
  const acoustic = createAcousticWall();
  acoustic.scale.setScalar(1.3);
  acoustic.position.set(0, -0.67, -3.32);
  scene.add(acoustic);
  studio = createMusicStudio();
  scene.add(studio.root);
  draw();
  renderer.shadowMap.needsUpdate = true;
  const frames = [
    { p: new THREE.Vector3(0, 0.73, 0.9), l: new THREE.Vector3(0, 0.63, -1.12) },
    { p: new THREE.Vector3(0, 2.65, 1.34), l: new THREE.Vector3(0, 0.18, 0.89) },
    { p: new THREE.Vector3(2.18, 1.9, 3.15), l: new THREE.Vector3(2.18, 1.35, -0.34) },
  ];
  const sections = [$('laptop'), $('keyboard'), $('boxen')],
    links = [...document.querySelectorAll<HTMLAnchorElement>('[data-stop]')];
  const raycaster = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  const starts = new Map<number, { x: number; y: number }>(),
    heldPointers = new Map<number, () => void>();
  const heldKeys = new Map<string, () => void>();
  function pick(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -(((event.clientY - rect.top) / rect.height) * 2 - 1),
    );
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(studio!.clickables, false)[0];
  }
  function releasePointer(id: number) {
    const release = heldPointers.get(id);
    if (release) {
      release();
      heldPointers.delete(id);
    }
    starts.delete(id);
  }
  canvas.addEventListener('pointerdown', (event) => {
    const hit = pick(event),
      kind = hit?.object.userData.action;
    if (hit && (kind === 'piano' || kind === 'pad')) {
      const index = hit.object.userData.index;
      const release = kind === 'piano' ? playNote(index, hit.object) : playPad(index, hit.object);
      if (release) {
        heldPointers.set(event.pointerId, release);
        canvas.setPointerCapture(event.pointerId);
      }
      return;
    }
    starts.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  canvas.addEventListener('pointerup', (event) => {
    if (heldPointers.has(event.pointerId)) {
      releasePointer(event.pointerId);
      return;
    }
    const start = starts.get(event.pointerId);
    starts.delete(event.pointerId);
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
    const hit = pick(event);
    if (!hit) return;
    const kind = hit.object.userData.action;
    if (kind === 'screen' && hit.uv) {
      const action = studio!.screenAction(hit.uv);
      if (action) act(action);
    } else if (kind === 'toggle') toggle();
  });
  canvas.addEventListener('pointercancel', (event) => releasePointer(event.pointerId));
  canvas.addEventListener('lostpointercapture', (event) => releasePointer(event.pointerId));
  const computerKeys: Record<string, number> = {
    KeyA: 60,
    KeyW: 61,
    KeyS: 62,
    KeyE: 63,
    KeyD: 64,
    KeyF: 65,
    KeyT: 66,
    KeyG: 67,
    KeyY: 68,
    KeyH: 69,
    KeyU: 70,
    KeyJ: 71,
    KeyK: 72,
    KeyO: 73,
    KeyL: 74,
    KeyP: 75,
    Semicolon: 76,
  };
  window.addEventListener('keydown', (event) => {
    if (
      activeStation !== 1 ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      (event.target instanceof Element &&
        !!event.target.closest('button,input,summary,textarea,[contenteditable=true]'))
    )
      return;
    const note = computerKeys[event.code],
      pad = /^Digit[1-8]$/.test(event.code) ? Number(event.code.slice(-1)) - 1 : -1;
    if (note === undefined && pad < 0) return;
    event.preventDefault();
    const release = note !== undefined ? playNote(note, studio!.pianoKeys.get(note)) : playPad(pad, studio!.pads[pad]);
    if (release) heldKeys.set(event.code, release);
  });
  window.addEventListener('keyup', (event) => {
    const release = heldKeys.get(event.code);
    if (release) {
      release();
      heldKeys.delete(event.code);
    }
  });
  const releaseAll = () => {
    for (const release of heldPointers.values()) release();
    heldPointers.clear();
    starts.clear();
    for (const release of heldKeys.values()) release();
    heldKeys.clear();
  };
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });
  const scrollbar = $('scene-scrollbar');
  const scrollRange = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
  function updateScrollbar() {
    const range = scrollRange(),
      value = range ? THREE.MathUtils.clamp(scrollY / range, 0, 1) : 0;
    scrollbar.style.setProperty('--scene-progress', value * 100 + '%');
    scrollbar.setAttribute('aria-valuenow', String(Math.round(value * 100)));
  }
  function scrollFromPointer(event: PointerEvent) {
    const rect = scrollbar.getBoundingClientRect(),
      value = THREE.MathUtils.clamp((event.clientY - rect.top - 8) / Math.max(1, rect.height - 16), 0, 1);
    window.scrollTo({ top: value * scrollRange(), behavior: 'instant' });
  }
  scrollbar.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    scrollbar.focus({ preventScroll: true });
    scrollbar.setPointerCapture(event.pointerId);
    scrollFromPointer(event);
  });
  scrollbar.addEventListener('pointermove', (event) => {
    if (scrollbar.hasPointerCapture(event.pointerId)) scrollFromPointer(event);
  });
  scrollbar.addEventListener('keydown', (event) => {
    const offsets: Record<string, number> = {
      ArrowUp: -innerHeight / 10,
      ArrowDown: innerHeight / 10,
      PageUp: -innerHeight,
      PageDown: innerHeight,
    };
    if (event.key === 'Home') window.scrollTo({ top: 0, behavior: 'instant' });
    else if (event.key === 'End') window.scrollTo({ top: scrollRange(), behavior: 'instant' });
    else if (event.key in offsets) window.scrollTo({ top: scrollY + offsets[event.key], behavior: 'instant' });
    else return;
    event.preventDefault();
  });
  window.addEventListener('scroll', updateScrollbar, { passive: true });
  window.addEventListener('resize', updateScrollbar);
  updateScrollbar();
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 48 : 38;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, camera.aspect < 1 ? 1 : 1.5));
    renderer.setSize(innerWidth, innerHeight);
    draw();
  }
  window.addEventListener('resize', resize);
  resize();
  let smooth = 0,
    last = performance.now(),
    lastDraw = 0;
  const look = new THREE.Vector3(),
    position = new THREE.Vector3();
  function animate(now: number) {
    requestAnimationFrame(animate);
    if (document.hidden) {
      last = now;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const tops = sections.map((section) => section.offsetTop),
      scroll = window.scrollY;
    const part = scroll < tops[1] ? 0 : 1;
    const target = part + THREE.MathUtils.clamp((scroll - tops[part]) / Math.max(1, tops[part + 1] - tops[part]), 0, 1);
    smooth += (target - smooth) * (reduced ? 1 : 1 - Math.exp(-5 * dt));
    const index = Math.min(1, Math.floor(smooth));
    let t = THREE.MathUtils.clamp(smooth - index, 0, 1);
    t = t * t * (3 - 2 * t);
    position.lerpVectors(frames[index].p, frames[index + 1].p, t);
    look.lerpVectors(frames[index].l, frames[index + 1].l, t);
    if (camera.aspect < 1) {
      const zoom = [1, 1.28, 1.05];
      const factor = Math.max(1, 1.03 / camera.aspect) * THREE.MathUtils.lerp(zoom[index], zoom[index + 1], t);
      position.sub(look).multiplyScalar(factor).add(look);
    }
    camera.position.copy(position);
    camera.lookAt(look);
    activeStation = Math.round(smooth);
    links.forEach((link, i) => {
      if (i === activeStation) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    let pulse = 0.15;
    if (!audio.paused && analyser && frequency) {
      analyser.getByteFrequencyData(frequency as Uint8Array<ArrayBuffer>);
      pulse = frequency.slice(0, 12).reduce((sum, n) => sum + n, 0) / (12 * 255);
    }
    const makingSound = !audio.paused || heldCount > 0 || now < instrumentUntil;
    studio!.animate(now, makingSound, makingSound ? Math.max(pulse, 0.18) : 0, reduced);
    if (!audio.paused && now - lastDraw > 160) {
      lastDraw = now;
      draw();
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
} catch (error) {
  console.error('3D-Studio konnte nicht gestartet werden:', error);
  document.body.classList.add('no-webgl');
  status.textContent = t('Die 3D-Ansicht ist nicht verfügbar. Die Beats können weiterhin abgespielt werden.');
}
