import { translateDocument, t } from '../i18n.js';
translateDocument();
import * as THREE from 'three';
import { createBoardArt } from '../world/src/board-art';
import {
  markerStorageKey,
  readMarkerInk,
  saveMarkerInk,
  type MarkerPoint,
  type MarkerStroke,
} from '../world/src/marker-ink';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const sections = [...document.querySelectorAll<HTMLElement>('.stage')];
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.scene-nav a')];
const canvas = $<HTMLCanvasElement>('#board-scene');
const boardTools = $('#board-tools');
const markerToggle = $<HTMLButtonElement>('#marker-toggle');
const markerUndo = $<HTMLButtonElement>('#marker-undo');
const markerClear = $<HTMLButtonElement>('#marker-clear');
const markerStatus = $('#marker-status');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let refreshBoard = () => {};
let strokes: MarkerStroke[] = [];
try {
  strokes = readMarkerInk();
} catch {
  markerStatus.textContent = t('Die gespeicherte Zeichnung konnte nicht geladen werden.');
}
function updateMarkerTools() {
  markerUndo.disabled = strokes.length === 0;
  markerClear.disabled = strokes.length === 0;
}
function persistInk() {
  try {
    saveMarkerInk(strokes);
    markerStatus.textContent = '';
  } catch {
    markerStatus.textContent = t('Speichern nicht möglich. Die Zeichnung bleibt nur während dieses Besuchs sichtbar.');
  }
  updateMarkerTools();
  refreshBoard();
}
updateMarkerTools();

addEventListener('storage', (event) => {
  if (event.key === markerStorageKey) {
    try {
      strokes = readMarkerInk();
      updateMarkerTools();
      refreshBoard();
    } catch {
      markerStatus.textContent = t('Die Zeichnung konnte nicht geladen werden.');
    }
  }
});
addEventListener('pageshow', () => {
  try {
    strokes = readMarkerInk();
    updateMarkerTools();
    refreshBoard();
  } catch {
    markerStatus.textContent = t('Die Zeichnung konnte nicht geladen werden.');
  }
});
try {
  let invalidate = () => {};
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  // PCFSoftShadowMap is deprecated in three r182; PCF with a radius gives soft edges.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101c15);
  scene.fog = new THREE.Fog(0x101c15, 25, 48);
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xe6f2dc, 0x263a2d, 2));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.2);
  sun.position.set(-5, 12, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 12, bottom: -4, near: 0.1, far: 35 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);
  const glow = new THREE.PointLight(0xb7d9a6, 38, 20, 2);
  glow.position.set(1, 8, 5);
  scene.add(glow);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 40),
    new THREE.MeshStandardMaterial({ color: 0x1a2b20, roughness: 0.85 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  scene.add(floor);
  const { root, positions, clickables, decorations, refresh } = createBoardArt(
    () => strokes,
    () => invalidate(),
  );
  scene.add(root);
  refreshBoard = refresh;
  const raycaster = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  let press: { x: number; y: number } | null = null;
  let markerMode = false,
    drawingId: number | null = null,
    currentStroke: MarkerStroke | null = null;
  function setMarkerMode(enabled: boolean) {
    markerMode = enabled;
    markerToggle.setAttribute('aria-pressed', String(enabled));
    markerToggle.textContent = t(enabled ? '✓ Marker aktiv · Fertig' : '✎ Marker verwenden');
    canvas.classList.toggle('marker-active', enabled);
    decorations[3].visible = !enabled;
    if (!enabled && drawingId !== null) finishDrawing();
    invalidate();
  }
  markerToggle.addEventListener('click', () => setMarkerMode(!markerMode));
  markerUndo.addEventListener('click', () => {
    if (strokes.length) {
      strokes.pop();
      persistInk();
    }
  });
  markerClear.addEventListener('click', () => {
    if (strokes.length) {
      strokes = [];
      persistInk();
    }
  });
  function hitAt(event: PointerEvent, objects: THREE.Object3D[]) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -(((event.clientY - rect.top) / rect.height) * 2 - 1),
    );
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(objects, false)[0];
  }
  function addMarkerPoint(event: PointerEvent) {
    const uv = hitAt(event, [clickables[3]])?.uv;
    if (!uv) {
      currentStroke = null;
      return;
    }
    const point: MarkerPoint = [Math.max(0, Math.min(1, uv.x)), Math.max(0, Math.min(1, 1 - uv.y))];
    if (!currentStroke || currentStroke.length >= 1500) {
      if (strokes.length >= 500) {
        markerStatus.textContent = t('Die Zeichenfläche ist voll. Entferne einen Strich, um weiterzuzeichnen.');
        return;
      }
      currentStroke = [point];
      strokes.push(currentStroke);
    } else {
      const previous = currentStroke[currentStroke.length - 1];
      if (Math.hypot(point[0] - previous[0], point[1] - previous[1]) < 0.001) return;
      currentStroke.push(point);
    }
    updateMarkerTools();
    refreshBoard();
  }
  function finishDrawing() {
    if (drawingId === null) return;
    drawingId = null;
    currentStroke = null;
    persistInk();
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (markerMode) {
      if (event.button !== 0 || drawingId !== null || !hitAt(event, [clickables[3]])) return;
      event.preventDefault();
      drawingId = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
      addMarkerPoint(event);
      return;
    }
    press = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drawingId !== event.pointerId) return;
    event.preventDefault();
    const points = event.getCoalescedEvents?.() || [event];
    if (points.length) points.forEach(addMarkerPoint);
    else addMarkerPoint(event);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (drawingId === event.pointerId) {
      addMarkerPoint(event);
      finishDrawing();
      return;
    }
    if (markerMode || !press || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) {
      press = null;
      return;
    }
    press = null;
    const hit = hitAt(event, clickables)?.object;
    if (hit?.userData.action === 'notes') {
      if (boardTools.hidden) navLinks[4].click();
      else setMarkerMode(true);
    } else if (hit?.userData.url) location.href = hit.userData.url;
  });
  canvas.addEventListener('pointercancel', (event) => {
    if (drawingId === event.pointerId) finishDrawing();
    press = null;
  });
  canvas.addEventListener('lostpointercapture', (event) => {
    if (drawingId === event.pointerId) finishDrawing();
  });

  const scrollbar = $<HTMLElement>('#scene-scrollbar');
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
  let target = 0,
    position = 0,
    raf = 0,
    last = performance.now();
  invalidate = () => {
    if (!raf) raf = requestAnimationFrame(render);
  };
  function measure() {
    const scroll = window.scrollY;
    let i = sections.length - 1;
    while (i > 0 && scroll < sections[i].offsetTop) i--;
    const next = sections[i + 1];
    target =
      i +
      (next
        ? Math.max(0, Math.min(1, (scroll - sections[i].offsetTop) / (next.offsetTop - sections[i].offsetTop)))
        : 0);
    const active = Math.min(sections.length - 1, Math.round(target));
    navLinks.forEach((link, n) =>
      n === active ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current'),
    );
    boardTools.hidden = active !== 4;
    if (active !== 4 && markerMode) setMarkerMode(false);
    updateScrollbar();
    if (!raf) raf = requestAnimationFrame(render);
  }
  function frame(index: number, mobile: boolean) {
    if (index === 0)
      return { p: new THREE.Vector3(0, 6.1, mobile ? 27.5 : 16), l: new THREE.Vector3(0, mobile ? 4.7 : 5, 0) };
    const x = positions[index - 1];
    return {
      p: new THREE.Vector3(x + (mobile ? 0.3 : 1.55), 3.8, mobile ? 13.5 : 6.6),
      l: new THREE.Vector3(x, 3.3, 0.1),
    };
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    measure();
  }
  function render(now: number) {
    raf = 0;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    position = reduced.matches ? target : position + (target - position) * (1 - Math.exp(-dt * 8));
    if (Math.abs(position - target) < 0.001) position = target;
    const mobile = innerWidth <= 700,
      a = Math.floor(position),
      b = Math.min(a + 1, 4),
      t = position - a;
    const from = frame(a, mobile),
      to = frame(b, mobile);
    camera.position.copy(from.p).lerp(to.p, t);
    const arc = Math.sin(Math.PI * t);
    camera.position.z -= arc * (mobile ? 0.5 : 1.2);
    camera.position.y += arc * 0.55;
    camera.position.x += arc * (a % 2 === 0 ? 0.45 : -0.45);
    camera.lookAt(from.l.lerp(to.l, t));
    if (!reduced.matches)
      decorations.forEach((prop, i) => {
        prop.rotation.y = Math.sin(now * 0.0012 + i) * 0.12;
        prop.position.y = -0.88 + Math.sin(now * 0.0014 + i) * 0.035;
      });
    renderer.render(scene, camera);
    if (position !== target || (!reduced.matches && !document.hidden)) raf = requestAnimationFrame(render);
  }
  addEventListener('scroll', measure, { passive: true });
  addEventListener('resize', resize);
  reduced.addEventListener('change', measure);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) measure();
  });
  resize();
} catch (error) {
  console.warn('3D-Ansicht konnte nicht gestartet werden.', error);
  document.documentElement.classList.add('no-webgl');
  canvas.hidden = true;
  boardTools.hidden = true;
}
