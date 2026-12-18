import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

/** Hash court du commit : GITHUB_SHA en CI, sinon git ; rien si indisponible. */
function hashCommit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
}

export default defineConfig({
  base: '/BACOTI/',
  define: {
    __VERSION__: JSON.stringify({ date: new Date().toISOString(), commit: hashCommit() }),
  },
  server: {
    // Les banques d'exercices sont dans contenu/, à la racine du dépôt, hors de app/.
    fs: { allow: ['..'] },
  },
  build: {
    rolldownOptions: {
      input: { index: 'index.html', diagnostic: 'diagnostic.html' },
    },
  },
  plugins: [
    VitePWA({
      registerType: 'prompt', // la nouvelle version attend un moment sûr (voir src/mise-a-jour.ts)
      injectRegister: false, // enregistrement fait dans src/mise-a-jour.ts
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'BACOTI',
        short_name: 'BACOTI',
        description: 'Réviser en jouant, du CP à la 3e.',
        lang: 'fr',
        display: 'standalone',
        orientation: 'any',
        background_color: '#140c33',
        theme_color: '#140c33',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Tout le build est mis en cache : le jeu s'ouvre hors réseau.
        globPatterns: ['**/*.{js,css,html,json,png,svg,webmanifest}'],
        // Les banques tiennent en un fichier d'environ 10 Mo : tout doit rester jouable hors réseau.
        maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    passWithNoTests: true,
  },
});
