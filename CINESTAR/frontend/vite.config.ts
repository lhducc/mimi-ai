import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(() => {
  const env = process.env; // defaults below; optional overrides come from the shell
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: Number(env.CINESTAR_FRONTEND_PORT ?? 5180),
      strictPort: true,
      // Same-origin proxy keeps the SameSite=Strict session cookie working in dev.
      proxy: { '/api': { target: env.CINESTAR_API_TARGET ?? `http://localhost:${env.CINESTAR_BACKEND_PORT ?? 8088}`, changeOrigin: false } },
    },
  };
});
