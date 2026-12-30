import { prepareLanguage, translateDocument } from './i18n.js';

// Every page starts here: translate its text first, then load the script that reads it.
const entries = {
  home: () => import('./main.js'),
  skills: () => import('./kenntnisse.js'),
  world: () => import('./world/src/main.ts'),
  beats: () => import('./beatmanager/studio.ts'),
  board: () => import('./whiteboard/board.ts'),
};
prepareLanguage().then(() => {
  translateDocument();
  return entries[document.body.dataset.i18nEntry]?.();
});
