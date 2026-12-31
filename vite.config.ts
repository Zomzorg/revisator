import { defineConfig } from 'vite';

// Chemins relatifs : le site marche quel que soit le nom du dépôt GitHub Pages.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
