import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/BACOTI/',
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
      registerType: 'autoUpdate',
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
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    passWithNoTests: true,
  },
});
