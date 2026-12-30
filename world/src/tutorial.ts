import { t } from '../../i18n.js';

const storageKey = 'world-touch-tutorial';
const steps = [
  { id: 'move', text: 'Schieb den Joystick, um zu laufen.', goal: 1.1 },
  { id: 'look', text: 'Wisch über den Raum, um dich umzusehen.', goal: 0.7 },
  { id: 'jump', text: 'Tippe auf den Pfeil, um zu springen.', goal: 1 },
  { id: 'go', text: 'Geh zu einer Raute, um etwas zu öffnen.', goal: 6 },
] as const;

// First visit on a phone: one gesture at a time, and each step waits until it was really done.
export class TouchTutorial {
  private step = -1;
  private progress = 0;
  private pause = 0;
  private last: { x: number; z: number; yaw: number } | null = null;
  private card: HTMLElement;
  private text: HTMLElement;
  private skip: HTMLElement;
  private dots: HTMLElement[];

  constructor(private hud: HTMLElement) {
    this.card = hud.querySelector('#tutorial')!;
    this.text = hud.querySelector('#tutorial-text')!;
    this.skip = hud.querySelector('#tutorial-skip')!;
    this.dots = [...hud.querySelectorAll<HTMLElement>('.tutorial-dots i')];
    this.skip.addEventListener('click', () => this.finish());
  }
  startOnFirstVisit() {
    try {
      if (localStorage.getItem(storageKey)) return;
    } catch {
      /* Storage is optional. */
    }
    this.start();
  }
  start() {
    this.show(0);
  }

  private show(step: number) {
    this.step = step;
    this.progress = 0;
    this.pause = 0;
    this.last = null;
    this.hud.dataset.step = steps[step].id;
    this.card.classList.remove('is-done');
    this.card.hidden = false;
    this.text.textContent = t(steps[step].text);
    this.skip.textContent = t(step === steps.length - 1 ? 'Alles klar' : 'Überspringen');
    this.dots.forEach((dot, index) => {
      dot.className = index < step ? 'done' : index === step ? 'now' : '';
    });
  }
  private finish() {
    this.step = -1;
    this.card.hidden = true;
    delete this.hud.dataset.step;
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      /* Storage is optional. */
    }
  }
  update(dt: number, x: number, z: number, yaw: number, jumping: boolean, prompt: boolean) {
    if (this.step < 0) return;
    if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause <= 0) this.show(this.step + 1);
      return;
    }
    const last = this.last || { x, z, yaw },
      id = steps[this.step].id;
    this.last = { x, z, yaw };
    if (id === 'move') this.progress += Math.hypot(x - last.x, z - last.z);
    else if (id === 'look') this.progress += Math.abs(yaw - last.yaw);
    else if (id === 'jump') this.progress += jumping ? 1 : 0;
    else this.progress += prompt ? dt * 2.5 : dt;
    if (this.progress < steps[this.step].goal) return;
    if (id === 'go') {
      this.finish();
      return;
    }
    // A short tick confirms the step before the next one appears.
    this.card.classList.add('is-done');
    this.dots[this.step].className = 'done';
    this.pause = 0.8;
  }
}
