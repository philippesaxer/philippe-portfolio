const clamp = (value) => Math.max(0, Math.min(1, value));

// The vertical progress line beside the 3D views works like a scrollbar: drag, click or use the keyboard.
export function initSceneScrollbar(scrollbar) {
  const scrollTo = (top) => window.scrollTo({ top, behavior: 'instant' });
  const range = () => Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight);
  function scrollFromPointer(event) {
    const { top, height } = scrollbar.getBoundingClientRect();
    scrollTo(clamp((event.clientY - top - 8) / Math.max(1, height - 16)) * range());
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
    const targets = {
      Home: 0,
      End: range(),
      ArrowUp: scrollY - innerHeight / 10,
      ArrowDown: scrollY + innerHeight / 10,
      PageUp: scrollY - innerHeight,
      PageDown: scrollY + innerHeight,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    scrollTo(targets[event.key]);
  });
  function update() {
    const total = range(),
      percent = total ? clamp(scrollY / total) * 100 : 0;
    scrollbar.style.setProperty('--scene-progress', percent.toFixed(2) + '%');
    scrollbar.setAttribute('aria-valuenow', String(Math.round(percent)));
  }
  return { update, range };
}
