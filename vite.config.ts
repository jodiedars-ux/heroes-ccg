import { defineConfig } from 'vite';

// При деплое на GitHub Pages игра живёт в /heroes-ccg/.
// Локально (vite dev / preview) работаем от корня.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/heroes-ccg/' : '/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
}));
