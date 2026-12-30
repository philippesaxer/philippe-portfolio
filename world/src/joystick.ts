// A floating thumb stick: it appears wherever the thumb lands in its zone and follows long drags.
const radius = 52,
  deadZone = 0.14;

export class Joystick {
  x = 0;
  y = 0;
  running = false;
  private pointer: number | null = null;
  private origin = { x: 0, y: 0 };
  private base: HTMLElement;
  private knob: HTMLElement;

  constructor(private zone: HTMLElement) {
    this.base = zone.querySelector('.joystick')!;
    this.knob = zone.querySelector('.joystick-knob')!;
    zone.addEventListener('pointerdown', (event) => {
      if (this.pointer !== null) return;
      event.preventDefault();
      this.pointer = event.pointerId;
      zone.setPointerCapture(event.pointerId);
      this.origin = { x: event.clientX, y: event.clientY };
      zone.classList.add('is-active');
      this.place();
      this.drag(event.clientX, event.clientY);
    });
    zone.addEventListener('pointermove', (event) => {
      if (event.pointerId === this.pointer) this.drag(event.clientX, event.clientY);
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      zone.addEventListener(name, (event) => {
        if (event.pointerId === this.pointer) this.reset();
      });
    zone.addEventListener('contextmenu', (event) => event.preventDefault());
  }
  private place() {
    const bounds = this.zone.getBoundingClientRect();
    this.base.style.left = this.origin.x - bounds.left + 'px';
    this.base.style.top = this.origin.y - bounds.top + 'px';
  }
  private drag(clientX: number, clientY: number) {
    let dx = clientX - this.origin.x,
      dy = clientY - this.origin.y;
    const distance = Math.hypot(dx, dy);
    if (distance > radius * 1.25) {
      // Pull the base along so that turning back never needs a long way.
      const pull = 1 - (radius * 1.25) / distance;
      this.origin.x += dx * pull;
      this.origin.y += dy * pull;
      dx -= dx * pull;
      dy -= dy * pull;
      this.place();
    }
    const reach = Math.hypot(dx, dy),
      limited = Math.min(reach, radius),
      scale = reach ? limited / reach : 0;
    this.knob.style.transform = `translate(${dx * scale}px,${dy * scale}px)`;
    const push = limited / radius,
      strength = push <= deadZone ? 0 : (push - deadZone) / (1 - deadZone);
    this.x = reach ? (dx / reach) * strength : 0;
    this.y = reach ? (-dy / reach) * strength : 0;
    // Pushing past the rim runs; easing back inside it walks again.
    this.running = reach > radius * (this.running ? 1 : 1.15);
    this.zone.classList.toggle('is-running', this.running);
    if (strength > 0.3) this.zone.classList.add('was-used');
  }
  reset() {
    this.pointer = null;
    this.x = 0;
    this.y = 0;
    this.running = false;
    this.zone.classList.remove('is-active', 'is-running');
    this.base.style.left = this.base.style.top = '';
    this.knob.style.transform = '';
  }
}
