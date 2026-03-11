import { defineConfig } from 'vite';

export default defineConfig({
  base: '/controller/',
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/ws/game': {
        target: 'ws://localhost:9001',
        ws: true,
      },
    },
  },
  build: {
    target: 'esnext',
  },
});
