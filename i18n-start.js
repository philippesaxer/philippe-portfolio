import { prepareLanguage } from './i18n.js';

const entries = {
  home: () => import('./main.js'),
  skills: () => import('./kenntnisse.js'),
  privacy: () => import('./i18n-init.js'),
  world: () => import('./world/src/main.ts'),
  beats: () => import('./beatmanager/studio.ts'),
  board: () => import('./whiteboard/board.ts'),
};
const page = document.body.dataset.i18nEntry;
prepareLanguage()
  .catch(() => {})
  .then(() => entries[page]?.());
