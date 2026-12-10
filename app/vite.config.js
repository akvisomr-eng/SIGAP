import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { execSync } from 'node:child_process';

// Cap build — ditampilkan di layar gerbang & error boundary agar bundel yang
// benar-benar berjalan bisa diidentifikasi dari screenshot. Diturunkan dari
// commit terakhir yang mengubah app/ (stabil untuk source yang sama — mirror
// bot tidak perlu commit bila tidak ada perubahan).
const appBuild = (() => {
  try { return execSync('git log -1 --format=%h -- .').toString().trim(); }
  catch { return 'dev'; }
})();

export default defineConfig({
  base: './', // relatif: jalan di /SIGAP/portal/ (GitHub Pages), / (Vercel), maupun subpath lain
  plugins: [react()],
  define: { __APP_BUILD__: JSON.stringify(appBuild) },
  server: { host: '0.0.0.0', port: 5173, strictPort: false, allowedHosts: true, fs: { allow: [path.resolve(__dirname, '..')] } },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
  build: { outDir: 'dist', sourcemap: false },
});
