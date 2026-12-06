import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Igual que en el Lab 16: el navegador pide /api/... a ESTE origen (5174) y Vite lo reenvía a Express (3001).
// Así no hace falta CORS en desarrollo. Puerto 5174 para convivir con React (5173).
const proxy = { '/api': 'http://127.0.0.1:3001' };

export default defineConfig({
  plugins: [vue()],
  server: { host: '127.0.0.1', port: 5174, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 4174, strictPort: true, proxy },
});
