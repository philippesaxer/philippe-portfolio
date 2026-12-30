// The 3D world menu closes with Escape or a click anywhere else.
const worldMenu = document.querySelector('.world-menu');
document.addEventListener('pointerdown', (event) => {
  if (!worldMenu.contains(event.target)) worldMenu.open = false;
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !worldMenu.open) return;
  const inside = worldMenu.contains(document.activeElement);
  worldMenu.open = false;
  if (inside) worldMenu.querySelector('summary').focus();
});
worldMenu.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !worldMenu.contains(event.relatedTarget)) worldMenu.open = false;
});

// Mark the section being read in the main navigation.
const sectionLinks = [...document.querySelectorAll('.primary-nav > a[href^="#"]')];
const readSections = sectionLinks.map((link) => document.querySelector(link.hash));
const atPageEnd = () => window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 2;
let markQueued = false;
function markCurrentSection() {
  markQueued = false;
  if (document.body.classList.contains('immersive')) return;
  const line = window.innerHeight * 0.4;
  let current = -1;
  readSections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= line) current = index;
  });
  if (window.scrollY > 0 && atPageEnd()) current = readSections.length - 1;
  sectionLinks.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function queueMark() {
  if (!markQueued) {
    markQueued = true;
    requestAnimationFrame(markCurrentSection);
  }
}
window.addEventListener('scroll', queueMark, { passive: true });
window.addEventListener('resize', queueMark);
queueMark();

// Reading view: content rises softly into place the first time it is reached.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const groups = [
    '.section-heading',
    '.about-block > :first-child',
    '.about-copy > *',
    '.skills-overview > *',
    '.project-grid',
    '.contact-info',
    '.contact-more',
  ];
  const items = groups.flatMap((selector) => [...document.querySelectorAll(selector)]);
  const show = (item, delay = 0) => {
    observer.unobserve(item);
    item.style.setProperty('--reveal-delay', delay + 'ms');
    item.classList.add('is-in');
    // Hand the element back to its normal styles once it has arrived.
    setTimeout(() => {
      item.classList.remove('reveal', 'is-in');
      item.style.removeProperty('--reveal-delay');
    }, 1100 + delay);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      if (document.body.classList.contains('immersive')) return;
      let order = 0;
      entries.forEach((entry) => {
        if (entry.isIntersecting) show(entry.target, order++ * 90);
        else if (entry.boundingClientRect.bottom < 0) show(entry.target);
      });
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  items.forEach((item) => {
    item.classList.add('reveal');
    observer.observe(item);
  });
  // Leaving the 3D view starts the observation again; focus and deep links never wait for it.
  window.addEventListener('scenevisibilitychange', () => {
    items
      .filter((item) => item.classList.contains('reveal'))
      .forEach((item) => {
        observer.unobserve(item);
        observer.observe(item);
      });
  });
  document.addEventListener('focusin', (event) => {
    const item = event.target.closest?.('.reveal');
    if (item) show(item);
  });
  const linked =
    location.hash.startsWith('#projekt-') && document.getElementById(location.hash.slice(1))?.closest('.reveal');
  if (linked) linked.classList.remove('reveal');
}
