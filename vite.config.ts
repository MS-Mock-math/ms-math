/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** KaTeX woff/ttf zaxira shriftlarini tashlaydi: barcha zamonaviy brauzerlar woff2 ni o‘qiydi. */
const woff2Only = (): Plugin => ({
  name: 'katex-woff2-only',
  enforce: 'pre',
  transform(code, id) {
    if (!id.includes('katex') || !id.split('?')[0]?.endsWith('.css')) return;
    return code.replace(/,\s*url\([^)]+\.(?:woff|ttf)\)\s*format\(["'](?:woff|truetype)["']\)/g, '');
  },
});

/** VITE_PACK: savollar 104 ta o‘rniga 8 ta faylga yig‘iladi (fayl soni cheklangan joylar uchun) */
const order: string[] = [];
const pack = process.env.VITE_PACK
  ? [{ test: /src[\\/]data[\\/]bank[\\/]/, name: (id: string) => { if (!order.includes(id)) order.push(id); return `savollar-${(order.indexOf(id) % 8) + 1}`; } }]
  : [];

export default defineConfig({
  // Ichki sahifalar (/mavzu/...) to‘g‘ri ochilishi uchun ildizdan. Boshqa papkada turgan nashr uchun VITE_BASE bering.
  base: process.env.VITE_BASE ?? '/',
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  plugins: [woff2Only(), react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 700,
    assetsInlineLimit: 0, // qat’iy CSP bo‘lgan hostingda ham shriftlar ochilsin
    rolldownOptions: { output: { codeSplitting: { groups: [...pack, { name: 'katex', test: /node_modules[\\/]katex/ }, { name: 'supabase', test: /node_modules[\\/]@supabase/ }, { name: 'vendor', test: /node_modules/ }] } } },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
