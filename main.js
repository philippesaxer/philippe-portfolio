import { translateDocument, t, format } from './i18n.js';
import { initSceneScrollbar } from './scene-scrollbar.js';
import './project-carousel.js';
import './reading-view.js';

// The semantic project cards are the shared source for the reading and 3D views.
const projects = [...document.querySelectorAll('.project-card')].map((card) => [
  card.querySelector('h3').textContent,
  card.querySelector('.project-category').textContent,
  card.querySelector('.project-summary').textContent,
  card.querySelector('details')?.id || '',
  [...card.querySelectorAll('.badges span')].map((tag) => tag.textContent),
]);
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
const sceneScrollbar = initSceneScrollbar(document.querySelector('#scene-scrollbar'));
const sceneAccess = document.querySelector('#scene-access');
const isImmersive = () => document.body.classList.contains('immersive');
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
  if (isImmersive()) {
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
function updateSceneScrollbar() {
  if (!isImmersive()) return;
  sceneScrollbar.update();
  const range = sceneScrollbar.range();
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
  if (isImmersive()) {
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

// Links to a section keep their place in the reading view; the normal entry opens in 3D.
if (!location.hash) showScene({ automatic: true });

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
