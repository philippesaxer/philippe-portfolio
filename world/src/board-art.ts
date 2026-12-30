import * as THREE from 'three';
import { fitCanvasText, wrapCanvasText } from '../../canvas-text.js';
import { t } from '../../i18n.js';
import { activeProjects } from './projects';
import { drawMarkerInk, type MarkerStroke } from './marker-ink';

// The room and the dedicated page share the same physical board and cards.
export function createBoardArt(getStrokes: () => MarkerStroke[], onChange: () => void = () => {}) {
  const root = new THREE.Group();
  const mat = (color: THREE.ColorRepresentation, roughness = 0.85, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  function box(
    parent: THREE.Object3D,
    size: [number, number, number],
    color: THREE.ColorRepresentation,
    pos: [number, number, number],
    roughness = 0.85,
  ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat(color, roughness));
    mesh.position.set(...pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function sphere(
    parent: THREE.Object3D,
    radius: number,
    color: THREE.ColorRepresentation,
    pos: [number, number, number],
  ) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), mat(color, 0.45, 0.15));
    mesh.position.set(...pos);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function texture(
    draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
    width = 1200,
    height = 900,
  ) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    draw(c.getContext('2d')!, width, height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function plane(
    parent: THREE.Object3D,
    map: THREE.Texture,
    width: number,
    height: number,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide }),
    );
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function wrap(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
    maxLines: number,
  ) {
    return wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines);
  }
  function curve(points: THREE.Vector3[], color: number, radius = 0.018) {
    const path = new THREE.CatmullRomCurve3(points);
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(path, 80, radius, 8, false),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.55 }),
    );
    root.add(mesh);
  }

  box(root, [23.5, 9.3, 0.45], 0x718174, [0, 4.8, -0.45]);
  box(root, [23, 8.8, 0.1], 0xe3e8e2, [0, 4.8, -0.17]);
  const wallTex = texture(
    (c, w, h) => {
      c.fillStyle = '#f6f6f1';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#a7b8a7';
      c.globalAlpha = 0.13;
      c.lineWidth = 1;
      for (let x = 0; x < w; x += 28) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      for (let y = 0; y < h; y += 28) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      c.globalAlpha = 1;
      // Hand-drawn marker details are part of the wall, behind the objects.
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.strokeStyle = '#b8d1b5';
      c.beginPath();
      c.arc(95, 125, 44, 0, Math.PI * 1.8);
      c.stroke();
      c.beginPath();
      c.moveTo(157, 84);
      c.lineTo(205, 64);
      c.lineTo(230, 104);
      c.stroke();
      c.strokeStyle = '#edb6a5';
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(1890 + i * 38, 130, 11, 0, Math.PI * 2);
        c.stroke();
      }
      c.strokeStyle = '#b7c8a5';
      c.setLineDash([12, 12]);
      c.beginPath();
      c.moveTo(115, 670);
      c.bezierCurveTo(400, 600, 650, 710, 880, 670);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#8e9f8d';
      c.font = '700 20px system-ui';
      c.fillText('IDEAS  /  CONNECT  /  CREATE', 80, 730);
    },
    2048,
    768,
  );
  plane(root, wallTex, 22.8, 8.6, 0, 4.8, -0.1);
  box(root, [23.4, 0.18, 0.3], 0xc2cdc3, [0, 9.39, -0.1]);
  box(root, [23.4, 0.18, 0.5], 0xc2cdc3, [0, 0.22, 0.02]);
  box(root, [0.18, 9.2, 0.3], 0xc2cdc3, [-11.65, 4.8, -0.1]);
  box(root, [0.18, 9.2, 0.3], 0xc2cdc3, [11.65, 4.8, -0.1]);

  // Physical markers and an eraser sit on the board's aluminium tray.
  const markerColors = [0x719a72, 0xe17c90, 0xf2b758, 0x9eb58b];
  markerColors.forEach((color, i) => {
    const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.02, 16), mat(0xf6f7f4, 0.35));
    marker.rotation.z = Math.PI / 2;
    marker.position.set(-9.4 + i * 1.3, 0.36, 0.23);
    marker.castShadow = true;
    root.add(marker);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.25, 16), mat(color, 0.38));
    cap.rotation.z = Math.PI / 2;
    cap.position.set(-9.85 + i * 1.3, 0.36, 0.23);
    root.add(cap);
  });
  const eraser = box(root, [0.85, 0.16, 0.32], 0x879a89, [8.8, 0.36, 0.18]);
  eraser.rotation.z = 0.04;
  const titleTex = texture(
    (c, w, h) => {
      c.fillStyle = '#f9f9f4';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#20372b';
      c.font = '700 105px system-ui';
      fitCanvasText(c, t('Projekte, an denen ich aktuell arbeite.'), 65, 195, 1050);
    },
    1200,
    320,
  );
  box(root, [9.2, 2.5, 0.08], 0xf2f3ef, [0, 7.45, 0.12]);
  plane(root, titleTex, 9.15, 2.45, 0, 7.45, 0.17);
  sphere(root, 0.09, 0x5e765f, [-4.35, 8.53, 0.26]);
  sphere(root, 0.09, 0x5e765f, [4.35, 8.53, 0.26]);

  const positions = [-8, -3, 2, 7];
  const projectColors = ['#fff0bc', '#dcebd5', '#f9dce5', '#e6ebd9'];
  const projectUrls = ['/world/', '/#projekte', '/#projekte'];
  const clickables: THREE.Object3D[] = [];
  let noteMap: THREE.CanvasTexture | null = null;
  const decorations: THREE.Group[] = [];

  function drawCard(index: number) {
    return (c: CanvasRenderingContext2D, w: number, h: number) => {
      c.fillStyle = projectColors[index];
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(49,66,95,.18)';
      c.lineWidth = 3;
      c.strokeRect(32, 32, w - 64, h - 64);
      const item = activeProjects[index];
      c.fillStyle = ['#a56b21', '#5d855e', '#b05c78', '#788e65'][index];
      c.font = '700 30px system-ui';
      fitCanvasText(
        c,
        index === 3
          ? t('DEIN PLATZ AUF DEM BOARD')
          : String(index + 1).padStart(2, '0') + '  /  ' + (item.tag || t('PROJEKT')),
        72,
        100,
        1055,
      );
      c.fillStyle = '#20372b';
      c.font = '700 92px system-ui';
      const title = index === 3 ? t('Deine Ideen.') : item.title;
      let y = wrap(c, title, 72, 240, 900, 94, 2);
      c.fillStyle = '#435a48';
      c.font = '500 46px system-ui';
      if (index !== 3) wrap(c, item.detail, 72, Math.max(385, y + 95), 800, 52, 5);
      c.fillStyle = '#687e68';
      c.font = '700 30px system-ui';
      fitCanvasText(
        c,
        t(index === 3 ? 'MARKER WÄHLEN  /  HIER SCHREIBEN' : 'KLICKEN  /  MEHR ENTDECKEN'),
        72,
        805,
        1055,
      );
    };
  }
  positions.forEach((x, index) => {
    const group = new THREE.Group();
    group.position.set(x, 3.35, 0.02);
    group.rotation.z = index % 2 ? -0.025 : 0.025;
    root.add(group);
    box(group, [4.2, 3.2, 0.09], projectColors[index], [0, 0, 0.2]);
    const map = texture(drawCard(index));
    if (index === 3) noteMap = map;
    const paper = plane(group, map, 4.16, 3.16, 0, 0, 0.255);
    paper.userData.action = index === 3 ? 'notes' : 'link';
    paper.userData.url = projectUrls[index];
    clickables.push(paper);
    const pin = sphere(group, 0.095, 0x506b54, [0, 1.42, 0.35]);
    pin.scale.z = 0.7;
    const tape = box(group, [0.72, 0.19, 0.025], 0xfaf4e6, [1.5, 1.48, 0.32]);
    tape.rotation.z = -0.17;
    const prop = new THREE.Group();
    prop.position.set(1.3, -0.88, 0.8);
    group.add(prop);
    prop.scale.setScalar(1.65);
    decorations.push(prop);
    if (index === 0) {
      // A tiny room: the idea of a world becomes an object on the board.
      box(prop, [0.78, 0.08, 0.58], 0x648766, [0, -0.13, 0]);
      box(prop, [0.08, 0.55, 0.58], 0xd5e2cf, [-0.35, 0.18, 0]);
      box(prop, [0.72, 0.55, 0.08], 0xb8cbb2, [0, 0.18, -0.25]);
      box(prop, [0.29, 0.14, 0.23], 0xe49d62, [0.04, -0.02, -0.08]);
      box(prop, [0.18, 0.28, 0.08], 0xffe6a7, [-0.13, 0.24, -0.19]);
      box(prop, [0.32, 0.08, 0.13], 0xf0bb87, [0.03, 0.12, -0.13]);
      box(prop, [0.08, 0.22, 0.08], 0x3d5d48, [0.08, 0.26, -0.17]);
      sphere(prop, 0.075, 0xf4f5f1, [0.23, -0.02, 0.14]);
      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.14, 16), mat(0xffd07a));
      lamp.position.set(-0.22, 0.42, 0.06);
      prop.add(lamp);
    } else if (index === 1) {
      for (let j = 0; j < 3; j++) {
        const ticket = box(prop, [0.65, 0.38, 0.06], j === 0 ? 0xf4f8f1 : 0x9fc49b, [
          (j - 1) * 0.09,
          (1 - j) * 0.1,
          j * 0.08,
        ]);
        ticket.rotation.z = (j - 1) * 0.13;
      }
      sphere(prop, 0.07, 0x648e68, [0.17, 0.14, 0.3]);
      const bubble = box(prop, [0.31, 0.25, 0.08], 0x638d67, [0.36, 0.29, 0.38]);
      bubble.rotation.z = 0.12;
      const bubbleText = texture(
        (c, w, h) => {
          c.fillStyle = '#638d67';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#ffffff';
          c.font = '700 170px system-ui';
          c.fillText('?', 70, 175);
        },
        256,
        256,
      );
      plane(prop, bubbleText, 0.26, 0.22, 0.36, 0.29, 0.43);
    } else if (index === 2) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 12, 36), mat(0xb76683, 0.5, 0.3));
      ring.position.z = 0.1;
      prop.add(ring);
      box(prop, [0.035, 0.21, 0.035], 0xb76683, [0, 0.08, 0.13]);
      const hand = box(prop, [0.17, 0.035, 0.035], 0xb76683, [0.08, 0, 0.13]);
      hand.rotation.z = 0.4;
      sphere(prop, 0.045, 0xffd08b, [0, 0, 0.16]);
      const heart = new THREE.Shape();
      heart.moveTo(0, -0.18);
      heart.bezierCurveTo(-0.43, 0.06, -0.3, 0.32, 0, 0.13);
      heart.bezierCurveTo(0.3, 0.32, 0.43, 0.06, 0, -0.18);
      const heartMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(heart, {
          depth: 0.07,
          bevelEnabled: true,
          bevelSize: 0.025,
          bevelThickness: 0.025,
          bevelSegments: 2,
        }),
        mat(0xe583a3, 0.5),
      );
      heartMesh.scale.setScalar(0.7);
      heartMesh.position.set(0.36, -0.18, 0.3);
      prop.add(heartMesh);
    } else {
      const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), mat(0x94af81));
      pencil.rotation.z = -0.8;
      prop.add(pencil);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 6), mat(0x506650));
      tip.position.set(-0.37, -0.37, 0);
      tip.rotation.z = 2.35;
      prop.add(tip);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 6), mat(0xf5c2d5));
      cap.position.set(0.34, 0.34, 0);
      cap.rotation.z = -0.8;
      prop.add(cap);
      sphere(prop, 0.065, 0xffd47e, [-0.38, 0.26, 0.2]);
      sphere(prop, 0.04, 0x90b78a, [0.35, -0.23, 0.22]);
    }
  });
  const refreshBoard = () => {
    if (!noteMap) return;
    const c = noteMap.image as HTMLCanvasElement;
    const ctx = c.getContext('2d')!;
    drawCard(3)(ctx, c.width, c.height);
    drawMarkerInk(ctx, c.width, c.height, getStrokes());
    noteMap.needsUpdate = true;
    onChange();
  };
  refreshBoard();

  // Threads turn the separate ideas into one map.
  for (let i = 0; i < positions.length - 1; i++) {
    const a = positions[i],
      b = positions[i + 1];
    curve(
      [
        new THREE.Vector3(a, 4.82, 0.38),
        new THREE.Vector3(a + 1.5, 5.55, 0.55),
        new THREE.Vector3(b - 1.4, 5.65, 0.5),
        new THREE.Vector3(b, 4.82, 0.38),
      ],
      [0xf69b74, 0x89b589, 0xe69bb6][i],
      0.03,
    );
    sphere(root, 0.06, 0x8ba18a, [(a + b) / 2, 5.64, 0.53]);
  }
  curve(
    [new THREE.Vector3(-10, 6, 0.15), new THREE.Vector3(-7, 6.5, 0.24), new THREE.Vector3(-4, 5.95, 0.3)],
    0xa7c5a1,
    0.015,
  );
  curve(
    [new THREE.Vector3(4, 6, 0.15), new THREE.Vector3(7, 6.48, 0.25), new THREE.Vector3(10, 6, 0.15)],
    0xa7c5a1,
    0.015,
  );
  for (let i = 0; i < 18; i++) {
    const x = -10.4 + (i % 9) * 2.6,
      y = i < 9 ? 9.04 : 0.55;
    sphere(root, 0.035, 0xa8baa8, [x, y, 0.06]);
  }

  return { root, positions, clickables, decorations, refresh: refreshBoard };
}
