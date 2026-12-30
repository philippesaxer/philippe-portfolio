import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const pages = {
  main: 'index.html',
  kenntnisse: 'kenntnisse.html',
  datenschutz: 'datenschutz.html',
  world: 'world/index.html',
  beatmanager: 'beatmanager/index.html',
  whiteboard: 'whiteboard/index.html',
  // Old addresses that forward to the pages above or to the game.
  football: 'world/football/index.html',
  beats: 'world/beats/index.html',
  projects: 'world/projects/index.html',
  fussball: 'fussball/index.html',
};
const folders = Object.values(pages)
  .filter((page) => page.includes('/'))
  .map((page) => '/' + page.replace('/index.html', ''));

// GitHub Pages adds the missing slash to folder addresses; the local servers do the same here.
function addTrailingSlash(req, res, next) {
  const path = req.url?.split('?')[0];
  if (!folders.includes(path)) return next();
  res.writeHead(308, { Location: path + '/' + req.url.slice(path.length) });
  res.end();
}

export default defineConfig({
  plugins: [
    {
      name: 'trailing-slash',
      configureServer: (server) => void server.middlewares.use(addTrailingSlash),
      configurePreviewServer: (server) => void server.middlewares.use(addTrailingSlash),
    },
  ],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        Object.entries(pages).map(([name, page]) => [name, fileURLToPath(new URL(page, import.meta.url))]),
      ),
    },
  },
});
