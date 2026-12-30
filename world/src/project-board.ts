import * as THREE from 'three';
import { createBoardArt } from './board-art';
import { markerStorageKey, readMarkerInk, type MarkerStroke } from './marker-ink';

// The room shows the same board artwork as the dedicated whiteboard page, including the visitor's own drawing.
export function addProjectBoard(scene: THREE.Scene) {
  let ink = loadInk();
  const board = createBoardArt(() => ink);
  board.root.scale.setScalar(3.1 / 23.5);
  board.root.position.set(0, 1.55, 6.08);
  board.root.rotation.y = Math.PI;
  scene.add(board.root);
  const reload = () => {
    ink = loadInk();
    board.refresh();
  };
  window.addEventListener('pageshow', reload);
  window.addEventListener('storage', (event) => {
    if (event.key === markerStorageKey) reload();
  });
}

function loadInk(): MarkerStroke[] {
  try {
    return readMarkerInk();
  } catch {
    return [];
  }
}
