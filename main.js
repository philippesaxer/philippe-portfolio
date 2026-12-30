import { translateDocument, t, format } from './i18n.js';
translateDocument();
// The semantic project cards are the shared source for the reading and 3D views.
const projects = [...document.querySelectorAll('.project-card')].map((card) => [
  card.querySelector('h3').textContent,
  card.querySelector('.project-category').textContent,
  card.querySelector('.project-summary').textContent,
  card.querySelector('details')?.id || '',
  [...card.querySelectorAll('.badges span')].map((tag) => tag.textContent),
]);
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
  if (document.body.classList.contains('immersive') || !projectGrid.clientWidth) return;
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
    document.body.classList.contains('immersive') ||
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
window.addEventListener('pointerup', () => {
  if (carouselInteracting) {
    carouselInteracting = false;
    scheduleRotation();
  }
});
window.addEventListener('pointercancel', () => {
  if (carouselInteracting) {
    carouselInteracting = false;
    scheduleRotation();
  }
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
carouselArea.addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') {
    carouselHovered = true;
    scheduleRotation();
  }
});
carouselArea.addEventListener('pointerleave', (event) => {
  if (event.pointerType === 'mouse') {
    carouselHovered = false;
    scheduleRotation();
  }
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
// The detailed page is the shared source for the reading view and 3D keyboard.
async function loadSkills() {
  const response = await fetch('/kenntnisse.html');
  if (!response.ok) throw new Error('Kenntnisse konnten nicht geladen werden');
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  translateDocument(page);
  const cards = [...page.querySelectorAll('.skill-card[data-label]')].sort(
    (a, b) => Number(a.dataset.order) - Number(b.dataset.order),
  );
  if (cards.length !== 16) throw new Error('Ungültige Anzahl an Kenntnisbereichen');
  return cards.map((card) => [
    card.dataset.label,
    card.querySelector('h3').textContent,
    [...card.querySelectorAll('.badges span')].map((tag) => tag.textContent).join(', '),
  ]);
}
const toggle = document.querySelector('#view-toggle');
const navigation = document.querySelector('#scene-navigation');
const stationButtons = [...navigation.querySelectorAll('[data-station]')];
const stationSections = stationButtons.map((button) => document.getElementById(button.dataset.station));
const sceneScrollbar = document.querySelector('#scene-scrollbar');
const sceneAccess = document.querySelector('#scene-access');
let currentStation = 'start';
const status = document.querySelector('#scene-status');
const copies = [...document.querySelectorAll('.access-copy')];
let world,
  loading = false;
toggle.hidden = false;

function stationChanged(index) {
  currentStation = stationButtons[index]?.dataset.station || 'start';
  document.querySelector('#scene-pages').hidden = index !== 2;
}
function pageChanged(page) {
  const count = projects.length;
  document.querySelector('#scene-page-status').textContent = format('Seite {0} von {1}', page + 1, count);
  const previous = document.querySelector('#scene-previous');
  const next = document.querySelector('#scene-next');
  previous.disabled = page === 0;
  next.disabled = page >= count - 1;
  if (document.body.classList.contains('immersive')) {
    if (document.activeElement === next && next.disabled) previous.focus({ preventScroll: true });
    else if (document.activeElement === previous && previous.disabled) next.focus({ preventScroll: true });
  }
}
function showReading(target = '#start', focus = false) {
  document.body.classList.remove('immersive');
  document.documentElement.classList.remove('immersive-scrollbar');
  copies.forEach((copy) => {
    copy.inert = false;
  });
  navigation.hidden = true;
  sceneAccess.hidden = true;
  window.dispatchEvent(new Event('scenevisibilitychange'));
  window.dispatchEvent(new Event('resize'));
  const destination = document.querySelector(target) || document.querySelector('#start');
  if (destination instanceof HTMLDetailsElement) destination.open = true;
  destination.scrollIntoView({ behavior: 'instant', block: 'start' });
  if (focus) {
    const focusTarget =
      destination instanceof HTMLDetailsElement
        ? destination.querySelector('summary')
        : destination.querySelector('h1, h2') || destination;
    if (!focusTarget.hasAttribute('tabindex') && !focusTarget.matches('summary')) focusTarget.tabIndex = -1;
    focusTarget.focus({ preventScroll: true });
  }
}
async function showScene({ automatic = false } = {}) {
  if (loading) return;
  if (!world) {
    loading = true;
    toggle.disabled = true;
    status.textContent = t('3D-Ansicht wird geladen … Die Leseansicht bleibt verfügbar.');
    let interrupted = false;
    const cancelAutomatic = () => {
      if (automatic) interrupted = true;
    };
    const interactionEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    interactionEvents.forEach((type) => window.addEventListener(type, cancelAutomatic, { passive: true }));
    try {
      const [skills, { initScene }] = await Promise.all([loadSkills(), import('./scene.js')]);
      if (interrupted) {
        status.textContent = '';
        return;
      }
      world = initScene({
        skills,
        projects,
        onSkillSelect: () => {},
        onPageChange: pageChanged,
        onStationChange: stationChanged,
        onOpenTextView: () => showReading('#start', true),
        onOpenProject: (index) => showReading(projects[index]?.[3] ? `#${projects[index][3]}` : '#projekte', true),
        onContextLost: () => {
          showReading('#start', true);
          status.textContent = t(
            'Die 3D-Ansicht ist nicht mehr verfügbar. Du kannst hier weiterlesen oder die Seite neu laden.',
          );
          toggle.disabled = true;
        },
      });
      if (!world.available) throw new Error('WebGL unavailable');
      status.textContent = '';
    } catch (error) {
      console.warn('3D-Ansicht konnte nicht geladen werden:', error);
      status.textContent = t(
        'Die 3D-Ansicht konnte nicht geladen werden. Du kannst das Portfolio hier lesen oder es erneut versuchen.',
      );
      world = null;
      return;
    } finally {
      interactionEvents.forEach((type) => window.removeEventListener(type, cancelAutomatic));
      loading = false;
      toggle.disabled = false;
    }
  }
  document.body.classList.add('immersive');
  document.documentElement.classList.add('immersive-scrollbar');
  copies.forEach((copy) => {
    copy.inert = true;
  });
  navigation.hidden = false;
  sceneAccess.hidden = false;
  window.scrollTo({ top: 0, behavior: 'instant' });
  window.dispatchEvent(new Event('scenevisibilitychange'));
  window.dispatchEvent(new Event('resize'));
  stationChanged(0);
  updateSceneScrollbar();
  if (!automatic) stationButtons[0].focus({ preventScroll: true });
}
function sceneScrollRange() {
  const scroller = document.scrollingElement || document.documentElement;
  return Math.max(0, scroller.scrollHeight - scroller.clientHeight);
}
function updateSceneScrollbar() {
  if (!document.body.classList.contains('immersive')) return;
  const range = sceneScrollRange();
  const progress = range ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
  sceneScrollbar.style.setProperty('--scene-progress', (progress * 100).toFixed(2) + '%');
  sceneScrollbar.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
  let reachedStation = 0;
  stationSections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= 1) reachedStation = index;
  });
  if (range > 0 && window.scrollY >= range - 1) reachedStation = stationButtons.length - 1;
  stationButtons.forEach((button, index) => {
    if (index === reachedStation) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}
function scrollSceneFromPointer(event) {
  const rect = sceneScrollbar.getBoundingClientRect();
  const progress = Math.max(0, Math.min(1, (event.clientY - rect.top - 8) / Math.max(1, rect.height - 16)));
  window.scrollTo({ top: progress * sceneScrollRange(), behavior: 'instant' });
}
sceneScrollbar.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  sceneScrollbar.focus({ preventScroll: true });
  sceneScrollbar.setPointerCapture(event.pointerId);
  scrollSceneFromPointer(event);
});
sceneScrollbar.addEventListener('pointermove', (event) => {
  if (sceneScrollbar.hasPointerCapture(event.pointerId)) scrollSceneFromPointer(event);
});
sceneScrollbar.addEventListener('keydown', (event) => {
  const range = sceneScrollRange();
  const offsets = {
    ArrowUp: -window.innerHeight / 10,
    ArrowDown: window.innerHeight / 10,
    PageUp: -window.innerHeight,
    PageDown: window.innerHeight,
  };
  if (event.key === 'Home') window.scrollTo({ top: 0, behavior: 'instant' });
  else if (event.key === 'End') window.scrollTo({ top: range, behavior: 'instant' });
  else if (event.key in offsets) window.scrollTo({ top: window.scrollY + offsets[event.key], behavior: 'instant' });
  else return;
  event.preventDefault();
});
window.addEventListener('scroll', updateSceneScrollbar, { passive: true });
window.addEventListener('resize', updateSceneScrollbar);
toggle.addEventListener('click', () => showScene());
stationButtons.forEach((button) =>
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.station);
    window.scrollTo({
      top: target.getBoundingClientRect().top + window.scrollY,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }),
);
document
  .querySelector('#scene-read')
  .addEventListener('click', () =>
    showReading(currentStation.startsWith('notizen') ? '#ueber-mich' : `#${currentStation}`, true),
  );
document.querySelector('#scene-previous').addEventListener('click', () => world?.turnPage(-1));
document.querySelector('#scene-next').addEventListener('click', () => world?.turnPage(1));
document.querySelector('.skip-link').addEventListener('click', (event) => {
  if (document.body.classList.contains('immersive')) {
    event.preventDefault();
    showReading('#start', true);
  }
});
document.querySelector('.copy-email').addEventListener('click', async () => {
  const feedback = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText('philippesaxer8@gmail.com');
    feedback.textContent = t('E-Mail-Adresse kopiert.');
  } catch {
    feedback.textContent = t('Kopieren nicht möglich. Die Adresse steht direkt darüber.');
  }
});

// Deep links keep their reading-view destination; the normal entry opens in 3D.
if (location.hash.startsWith('#projekt-')) {
  const destination = document.getElementById(location.hash.slice(1));
  const card = destination?.closest('.project-card');
  if (destination instanceof HTMLDetailsElement && card) {
    destination.open = true;
    goToProject(projectCards.indexOf(card), true);
    requestAnimationFrame(() => destination.scrollIntoView({ behavior: 'instant', block: 'start' }));
  }
}
if (!location.hash) showScene({ automatic: true });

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
let markQueued = false;
function markCurrentSection() {
  markQueued = false;
  if (document.body.classList.contains('immersive')) return;
  const line = window.innerHeight * 0.4;
  let current = -1;
  readSections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= line) current = index;
  });
  if (window.scrollY > 0 && window.scrollY >= sceneScrollRange() - 2) current = readSections.length - 1;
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

// The return link is only present when arriving from the 3D world.
if (new URLSearchParams(location.search).get('mode') === 'game') {
  const worldReturn = document.createElement('a');

  worldReturn.href = '/world/?spawn=desk';
  worldReturn.textContent = t('← Zurück in den Raum');
  worldReturn.setAttribute('aria-label', t('Zurück in den 3D-Raum'));
  Object.assign(worldReturn.style, {
    position: 'fixed',
    bottom: '1rem',
    left: '1rem',
    zIndex: '9999',
    padding: '.75rem 1rem',
    background: '#d5e6c7',
    color: '#13291b',
    border: '1px solid #526f59',
    borderRadius: '999px',
    font: '700 14px system-ui',
    textDecoration: 'none',
    boxShadow: '0 4px 20px #0003',
  });
  document.body.append(worldReturn);
}
