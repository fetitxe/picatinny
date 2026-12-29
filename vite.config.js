import { siteBuild } from './src/site-build.js';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/picatinny/',
  plugins:[siteBuild()],
  worker: { format: 'es' },
  build: { target: 'es2022' },
});
