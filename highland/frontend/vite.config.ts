import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Má»™t app, ba entry HTML: `/` (khÃ¡ch), `/admin/`, `/shipper/`.
 * Dev: Ä‘Æ°á»ng dáº«n sÃ¢u nhÆ° /admin/orders hay /shipper/job/1 pháº£i tráº£ Ä‘Ãºng index.html cá»§a khu vá»±c Ä‘Ã³
 * (Vite máº·c Ä‘á»‹nh chá»‰ tráº£ index.html gá»‘c). Production lÃ m viá»‡c nÃ y báº±ng nginx.conf.
 */
function sectionFallback(sections: string[]): Plugin {
  const rewrite = (req: { url?: string }) => {
    const url = req.url ?? '';
    const path = url.split('?')[0];
    for (const s of sections) {
      const isSection = path === `/${s}` || path.startsWith(`/${s}/`);
      const lastSegment = path.split('/').pop() ?? '';
      // File cÃ³ Ä‘uÃ´i (.js, .css, .svg...) vÃ  /@vite, /src... Ä‘á»ƒ Vite tá»± xá»­ lÃ½.
      if (isSection && !lastSegment.includes('.') && !path.includes('/@')) {
        req.url = `/${s}/index.html${url.slice(path.length)}`;
        return;
      }
    }
  };
  return {
    name: 'section-html-fallback',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewrite(req);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewrite(req);
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_BACKEND_URL || 'http://localhost:8080';
  // Dev: bỏ header Origin để backend (Docker) không chặn CORS vì cổng 5173 không nằm trong danh sách cho phép.
  const api = {
    target,
    changeOrigin: true,
    configure: (p: { on: (e: 'proxyReq', cb: (req: { removeHeader: (n: string) => void }) => void) => void }) =>
      p.on('proxyReq', (req) => req.removeHeader('origin')),
  };
  const proxy = {
    '/api': api,
    '/images': { target, changeOrigin: true },
    '/uploads': { target, changeOrigin: true },
  };
  return {
    plugins: [react(), sectionFallback(['admin', 'shipper', 'quan'])],
    // maplibre-gl 6 nạp worker bằng new URL('./maplibre-gl-worker.mjs', import.meta.url).
    // Nếu Vite pre-bundle thì file worker không có trong .vite/deps → 504, bản đồ trắng.
    optimizeDeps: { exclude: ['maplibre-gl'] },
    build: {
      rollupOptions: {
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          admin: resolve(import.meta.dirname, 'admin/index.html'),
          shipper: resolve(import.meta.dirname, 'shipper/index.html'),
          quan: resolve(import.meta.dirname, 'quan/index.html'),
        },
      },
    },
    server: {
      port: 5175,
      strictPort: true,
      // Dev: chuyá»ƒn API vÃ  áº£nh sang backend Spring Boot Ä‘á»ƒ frontend vÃ  backend cÃ¹ng origin.
      proxy,
    },
    preview: { port: 5175, strictPort: true, proxy },
  };
});
