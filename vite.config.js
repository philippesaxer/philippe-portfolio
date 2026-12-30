import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

function redirectWorld(req, res, next) {
  const path = req.url?.split('?')[0];
  if (
    !path ||
    ![
      '/world',
      '/fussball',
      '/beatmanager',
      '/whiteboard',
      '/world/football',
      '/world/beats',
      '/world/projects',
    ].includes(path)
  )
    return next();
  res.writeHead(308, { Location: path + '/' + req.url.slice(path.length) });
  res.end();
}
export default defineConfig({
  plugins: [
    {
      name: 'world-station-pages',
      transformIndexHtml: {
        order: 'pre',
        handler(html, context) {
          const filename = context.filename.replaceAll(String.fromCharCode(92), '/');
          if (['/world/beats/index.html', '/world/projects/index.html'].some((path) => filename.endsWith(path)))
            return readFileSync(fileURLToPath(new URL('./world/index.html', import.meta.url)), 'utf8');
          return html;
        },
      },
    },
    {
      name: 'world-directory-redirect',
      configureServer(server) {
        server.middlewares.use(redirectWorld);
      },
      configurePreviewServer(server) {
        server.middlewares.use(redirectWorld);
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        kenntnisse: fileURLToPath(new URL('./kenntnisse.html', import.meta.url)),
        datenschutz: fileURLToPath(new URL('./datenschutz.html', import.meta.url)),
        world: fileURLToPath(new URL('./world/index.html', import.meta.url)),
        football: fileURLToPath(new URL('./world/football/index.html', import.meta.url)),
        beats: fileURLToPath(new URL('./world/beats/index.html', import.meta.url)),
        projects: fileURLToPath(new URL('./world/projects/index.html', import.meta.url)),
        fussball: fileURLToPath(new URL('./fussball/index.html', import.meta.url)),
        beatmanager: fileURLToPath(new URL('./beatmanager/index.html', import.meta.url)),
        whiteboard: fileURLToPath(new URL('./whiteboard/index.html', import.meta.url)),
      },
    },
  },
});
