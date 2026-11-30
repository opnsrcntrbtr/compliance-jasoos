import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { learningPlugin } from './scripts/vite-learning';

export default defineConfig({
  base: './',
  plugins: [learningPlugin()],
  build: {
    target: 'es2022',
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), evals: resolve(import.meta.dirname, 'evals/index.html') } },
  },
});
