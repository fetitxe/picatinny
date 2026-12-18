import { defineConfig } from 'vite';

export default defineConfig({
  base: '/picatinny/',
  worker: { format: 'es' },
  build: { target: 'es2022' },
});
