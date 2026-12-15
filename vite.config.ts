import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter({ fallback: '404.html' }),
      preprocess: vitePreprocess(),
    }),
  ],
  server: {
    allowedHosts: true,
    // A production build lands in build/, next to the sources; without this the
    // dev server reloads for every one of its output files while it runs.
    watch: {
      ignored: ['**/build/**'],
    },
  },
  // MapLibre spawns a module worker; pre-bundling it breaks that worker URL in dev.
  optimizeDeps: {
    exclude: ['maplibre-gl'],
  },
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    cssMinify: 'lightningcss',
    reportCompressedSize: false,
  },
});
