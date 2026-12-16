import { prepareLanguage } from './i18n.js';

const entries = {
  home: () => import('./main.js'),
  skills: () => import('./kenntnisse.js'),
  privacy: () => import('./i18n-init.js'),
  world: () => import('./world/src/main.ts'),
  beats: () => import('./beatmanager/studio.ts'),
  board: () => import('./whiteboard/board.ts')
};
const page = document.querySelector('script[data-i18n-entry]')?.getAttribute('data-i18n-entry');
prepareLanguage().catch(() => {}).then(() => entries[page]?.());
