import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Một app, một cổng, bốn khu vực. Mỗi khu vực là một entry riêng để tải nhẹ.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://localhost:8081', changeOrigin: true },
      '/images': { target: 'http://localhost:8081', changeOrigin: true },
      '/uploads': { target: 'http://localhost:8081', changeOrigin: true },
      '/swagger-ui': { target: 'http://localhost:8081', changeOrigin: true },
      '/v3': { target: 'http://localhost:8081', changeOrigin: true },
      '/actuator': { target: 'http://localhost:8081', changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
        quay: resolve(__dirname, 'quay/index.html'),
        taixe: resolve(__dirname, 'tai-xe/index.html'),
      },
    },
  },
});
