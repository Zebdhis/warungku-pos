import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base: './' memastikan aplikasi aman berjalan di GitHub Pages (subfolder),
// Vercel, Cloudflare Pages, maupun di dalam WebView APK (Capacitor).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
  },
});
