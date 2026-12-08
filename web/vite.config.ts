import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// The analytics engine lives in the extension's source and is shared, not copied.
// In the built site, a content security policy stops the page from sending anything to another server.
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'";
const csp = { name: 'csp', apply: 'build' as const, transformIndexHtml: (html: string) => html.replace('<head>', `<head>\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`) };
const core = fileURLToPath(new URL('../app/src', import.meta.url));
export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), csp],
  resolve: { alias: { '@core': core }, dedupe: ['react', 'react-dom', 'motion', 'tldts', 'html-to-image'] },
  worker: { format: 'es' },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== 'true',
    fs: { allow: ['..'] },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  test: { environment: 'node', globals: true },
});
