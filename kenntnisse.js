import { translateDocument } from './i18n.js';
translateDocument();
// Open a linked drawer when arriving from the overview or category navigation.
function revealLinkedDrawer() {
  const section = document.getElementById(location.hash.slice(1));
  const drawer = section?.querySelector('.skill-drawer');
  if (!drawer) return;
  drawer.open = true;
  requestAnimationFrame(() => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
}
window.addEventListener('hashchange', revealLinkedDrawer);
if (location.hash) revealLinkedDrawer();
