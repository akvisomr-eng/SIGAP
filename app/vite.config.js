import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  base: './', // relatif: jalan di /SIGAP/ (GitHub Pages), / (Vercel), maupun subpath lain
  plugins: [react()],
  // Cap waktu build — ditampilkan di layar galat/gerbang agar bundel yang benar-benar berjalan bisa diidentifikasi dari screenshot
  define: { __APP_BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ') + 'Z') },
  server: { host: '0.0.0.0', port: 5173, strictPort: false, allowedHosts: true, fs: { allow: [path.resolve(__dirname, '..')] } },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
  build: { outDir: 'dist', sourcemap: false },
});
