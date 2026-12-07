import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // Proxy de desarrollo: el navegador pide /api/... al MISMO origen (sin CORS) y Vite lo reenvía a Express
    // tal cual, sin quitar el prefijo: Express ya publica sus rutas bajo /api (/api/medicos → :3001/api/medicos).
    proxy: {
      '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true },
    },
  },
  // Lab 15: npm run build + npm run preview sirve dist/ en 4173 con el MISMO proxy hacia Express.
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    proxy: { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true } },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
