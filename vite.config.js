import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    open: '/index.html',
    hmr: { overlay: false } // biar overlay error gak nutup layar
  },
  preview: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    open: '/index.html'
  }
});