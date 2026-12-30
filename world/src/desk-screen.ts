import * as THREE from 'three';
import { fitCanvasText } from '../../canvas-text.js';
import { t } from '../../i18n.js';
import { activeProjects } from './projects';

const slideTime = 6;

// The desk monitor greets visitors and then cycles through the current projects.
export class DeskScreen {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private canvas = document.createElement('canvas');
  private texture: THREE.CanvasTexture;
  private cursor: THREE.Mesh;
  private slide = 0;
  private elapsed = 0;

  constructor() {
    this.canvas.width = 2048;
    this.canvas.height = 1152;
    this.canvas.getContext('2d')!.scale(2, 2);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.63, 1.48), new THREE.MeshBasicMaterial({ map: this.texture }));
    this.cursor = new THREE.Mesh(
      new THREE.PlaneGeometry(0.016, 0.17),
      new THREE.MeshBasicMaterial({ color: 0xc1d4b2 }),
    );
    this.cursor.position.z = 0.003;
    this.mesh.add(this.cursor);
    this.draw();
  }
  private draw() {
    const c = this.canvas.getContext('2d')!,
      project = activeProjects[this.slide - 1];
    c.fillStyle = '#192c20';
    c.fillRect(0, 0, 1024, 576);
    c.fillStyle = '#c1d4b2';
    c.font = '500 30px system-ui';
    c.fillText(project ? t('Aktuelle Projekte') : 'Philippe Saxer', 65, 75);
    c.fillStyle = '#f1f0e7';
    c.font = '80px Georgia';
    let last = 'Philippe.',
      baseline = 320;
    if (project) {
      last = project.title;
      baseline = 270;
      fitCanvasText(c, last, 65, baseline, 860);
    } else {
      fitCanvasText(c, t('Hallo, ich bin'), 65, 225, 890);
      c.fillText(last, 65, baseline);
    }
    const end = 65 + Math.min(c.measureText(last).width, 860) + 16;
    this.cursor.position.x = (end / 1024 - 0.5) * 2.63;
    this.cursor.position.y = (0.5 - (baseline - 27) / 576) * 1.48;
    c.fillStyle = '#bcd1ae';
    c.font = '31px system-ui';
    fitCanvasText(
      c,
      project ? project.detail : t('Ideen, Projekte und ein bisschen Neugier.'),
      65,
      project ? 350 : 405,
      890,
    );
    fitCanvasText(c, t('PORTFOLIO ÖFFNEN  ↗'), 65, 500, 890);
    // Dots show which page is on screen.
    for (let i = 0; i <= activeProjects.length; i++) {
      c.fillStyle = i === this.slide ? '#c1d4b2' : '#3f5a47';
      c.beginPath();
      c.arc(880 + i * 26, 490, 6, 0, Math.PI * 2);
      c.fill();
    }
    this.texture.needsUpdate = true;
  }
  update(dt: number, animate: boolean) {
    if (!animate) {
      this.cursor.visible = false;
      return;
    }
    this.elapsed += dt;
    if (this.elapsed >= slideTime) {
      this.elapsed = 0;
      this.slide = (this.slide + 1) % (activeProjects.length + 1);
      this.draw();
    }
    const fade = Math.min(1, this.elapsed / 0.35, (slideTime - this.elapsed) / 0.35);
    this.mesh.material.color.setScalar(0.25 + 0.75 * fade);
    this.cursor.visible = fade === 1 && this.elapsed % 1.06 < 0.53;
  }
}
