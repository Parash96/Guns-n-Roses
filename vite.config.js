import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readdirSync, existsSync } from 'node:fs';

const MODELS_DIR = resolve(import.meta.dirname, 'public/models');

/**
 * virtual:models — the list of member ids that have a public/models/<id>.glb.
 * Checked at build/dev time so the browser never requests a model that isn't there.
 */
function modelsManifest() {
  const id = 'virtual:models';
  const resolved = '\0' + id;
  const list = () => (existsSync(MODELS_DIR) ? readdirSync(MODELS_DIR).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)) : []);
  return {
    name: 'models-manifest',
    resolveId: (s) => (s === id ? resolved : null),
    load: (s) => (s === resolved ? `export default ${JSON.stringify(list())};` : null),
    configureServer(server) {
      const refresh = (file) => {
        if (!file.startsWith(MODELS_DIR)) return;
        const mod = server.moduleGraph.getModuleById(resolved);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.add(MODELS_DIR);
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}

/**
 * Preload the two latin faces every page uses (Anton, IBM Plex Mono 400/500), so the
 * hero title and the nav never wait for the CSS to be parsed before the fonts start
 * downloading. Build only (the hashed file names exist only in the bundle).
 */
function preloadFonts() {
  const want = [/^anton-latin-400-normal-.*\.woff2$/, /^ibm-plex-mono-latin-400-normal-.*\.woff2$/, /^ibm-plex-mono-latin-500-normal-.*\.woff2$/];
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const files = Object.keys(ctx.bundle).filter((f) => want.some((re) => re.test(f.split('/').pop())));
        return files.map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: '' }, injectTo: 'head-prepend' }));
      },
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [modelsManifest(), preloadFonts()],
  // Dev server only. Pre-bundle every page's dependencies at startup, so opening a
  // page for the first time never triggers "optimized dependencies changed" and a
  // half-loaded, unstyled page. Also skip crewmate worktrees and build output.
  optimizeDeps: {
    entries: ['index.html', 'member.html', 'albums.html', 'timeline.html', 'credits.html'],
  },
  server: {
    warmup: { clientFiles: ['src/main.js', 'src/member.js', 'src/albums.js', 'src/timeline.js', 'src/credits.js'] },
    watch: { ignored: ['**/.worktrees/**', '**/dist/**', '**/.firstmate/**', '**/.lavish/**'] },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        member: resolve(import.meta.dirname, 'member.html'),
        albums: resolve(import.meta.dirname, 'albums.html'),
        timeline: resolve(import.meta.dirname, 'timeline.html'),
        credits: resolve(import.meta.dirname, 'credits.html'),
      },
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](gsap|lenis)[\\/]/ },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 700, // three.js core is ~600 kB minified; it loads lazily after first paint
  },
});
