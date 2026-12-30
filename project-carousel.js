import { t, format } from './i18n.js';

// All cards stay in the document. Without JavaScript they remain a simple grid.
const projectGrid = document.querySelector('#project-controls');
const projectCards = [...projectGrid.querySelectorAll('.project-card')];
const carouselNavigation = document.querySelector('#project-carousel-navigation');
const carouselDots = document.querySelector('#project-carousel-dots');
const carouselPrevious = document.querySelector('#project-carousel-prev');
const carouselNext = document.querySelector('#project-carousel-next');
const carouselStatus = document.querySelector('#project-carousel-status');
const carouselArea = document.querySelector('#projekte .access-copy');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const isImmersive = () => document.body.classList.contains('immersive');
let currentProject = 0;
let automatic = !reducedMotion.matches;
let carouselVisible = false;
let carouselHovered = false;
let carouselFocused = false;
let carouselInteracting = false;
let rotationTimer, scrollTimer;
const dots = projectCards.map((card, index) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute(
    'aria-label',
    format('Projekt {0} von {1}: {2}', index + 1, projectCards.length, card.querySelector('h3').textContent),
  );
  dot.setAttribute('aria-controls', 'project-controls');
  dot.addEventListener('click', () => goToProject(index));
  carouselDots.append(dot);
  return dot;
});
projectGrid.classList.add('carousel-enabled');
projectGrid.setAttribute('aria-roledescription', t('Karussell'));
carouselNavigation.hidden = false;
function syncCarouselControls() {
  carouselStatus.textContent = `${currentProject + 1} / ${projectCards.length}`;
  carouselPrevious.disabled = currentProject === 0;
  carouselNext.disabled = currentProject === projectCards.length - 1;
  dots.forEach((dot, index) => {
    if (index === currentProject) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });
}
function closeOtherProjectDetails(selectedIndex) {
  projectCards.forEach((card, index) => {
    if (index !== selectedIndex)
      card.querySelectorAll('details[open]').forEach((detail) => {
        detail.open = false;
      });
  });
}
function updateCarousel() {
  if (isImmersive() || !projectGrid.clientWidth) return;
  const bounds = projectGrid.getBoundingClientRect();
  const center = bounds.left + bounds.width / 2;
  currentProject = projectCards.reduce(
    (best, card, index) => {
      const rect = card.getBoundingClientRect();
      return Math.abs(rect.left + rect.width / 2 - center) < best.distance
        ? { index, distance: Math.abs(rect.left + rect.width / 2 - center) }
        : best;
    },
    { index: 0, distance: Infinity },
  ).index;
  closeOtherProjectDetails(currentProject);
  syncCarouselControls();
}
function scheduleRotation() {
  clearTimeout(rotationTimer);
  if (
    !automatic ||
    !carouselVisible ||
    carouselHovered ||
    carouselFocused ||
    carouselInteracting ||
    document.hidden ||
    isImmersive() ||
    projectCards[currentProject].querySelector('details[open]')
  )
    return;
  rotationTimer = setTimeout(() => goToProject((currentProject + 1) % projectCards.length), 6000);
}
function goToProject(index, instant = false) {
  if (index < 0 || index >= projectCards.length) return;
  closeOtherProjectDetails(index);
  const bounds = projectGrid.getBoundingClientRect();
  const card = projectCards[index].getBoundingClientRect();
  const offset = card.left + card.width / 2 - (bounds.left + bounds.width / 2);
  currentProject = index;
  syncCarouselControls();
  if (Math.abs(offset) > 2)
    projectGrid.scrollBy({ left: offset, behavior: instant || reducedMotion.matches ? 'instant' : 'smooth' });
  scheduleRotation();
}
function updateCarouselFocus() {
  const active = document.activeElement;
  carouselFocused =
    (projectGrid.contains(active) || carouselNavigation.contains(active)) && active.matches(':focus-visible');
  scheduleRotation();
}
function onCarouselFocus(event) {
  updateCarouselFocus();
  const card = event.target.closest('.project-card');
  if (card) goToProject(projectCards.indexOf(card), true);
}
projectGrid.addEventListener('focusin', onCarouselFocus);
carouselNavigation.addEventListener('focusin', onCarouselFocus);
projectGrid.addEventListener('focusout', () => queueMicrotask(updateCarouselFocus));
carouselNavigation.addEventListener('focusout', () => queueMicrotask(updateCarouselFocus));
projectGrid.addEventListener('pointerdown', () => {
  carouselInteracting = true;
  scheduleRotation();
});
for (const name of ['pointerup', 'pointercancel'])
  window.addEventListener(name, () => {
    if (!carouselInteracting) return;
    carouselInteracting = false;
    scheduleRotation();
  });
projectGrid.addEventListener('toggle', scheduleRotation, true);
projectGrid.addEventListener('keydown', (event) => {
  if (event.target !== projectGrid || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  goToProject(currentProject + (event.key === 'ArrowRight' ? 1 : -1));
});
projectGrid.addEventListener(
  'scroll',
  () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      updateCarousel();
      scheduleRotation();
    }, 100);
  },
  { passive: true },
);
carouselPrevious.addEventListener('click', () => goToProject(currentProject - 1));
carouselNext.addEventListener('click', () => goToProject(currentProject + 1));
for (const name of ['pointerenter', 'pointerleave'])
  carouselArea.addEventListener(name, (event) => {
    if (event.pointerType !== 'mouse') return;
    carouselHovered = name === 'pointerenter';
    scheduleRotation();
  });
if ('IntersectionObserver' in window) {
  new IntersectionObserver(
    (entries) => {
      carouselVisible = entries[0].isIntersecting;
      scheduleRotation();
    },
    { threshold: 0.15 },
  ).observe(projectGrid);
} else carouselVisible = true;
document.addEventListener('visibilitychange', scheduleRotation);
window.addEventListener('scenevisibilitychange', scheduleRotation);
window.addEventListener('resize', () => {
  updateCarousel();
  scheduleRotation();
});
reducedMotion.addEventListener('change', (event) => {
  automatic = !event.matches;
  scheduleRotation();
});
syncCarouselControls();

// Deep links open the explanation of their project.
if (location.hash.startsWith('#projekt-')) {
  const destination = document.getElementById(location.hash.slice(1));
  const card = destination?.closest('.project-card');
  if (destination instanceof HTMLDetailsElement && card) {
    destination.open = true;
    goToProject(projectCards.indexOf(card), true);
    requestAnimationFrame(() => destination.scrollIntoView({ behavior: 'instant', block: 'start' }));
  }
}
