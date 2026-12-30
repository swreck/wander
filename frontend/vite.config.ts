import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      manifest: false, // We provide our own manifest.json in public/
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}'],
        // (Batch 261: the PDF maker is fetched only when someone asks for a PDF, never on a first load)
        globIgnores: ['**/summary-pdf-*.js', '**/summaryPdf-*.js'],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  // The libraries in a file of their own: its name (and the phone's saved copy) stays the same from one deploy to the
  // next, so a phone fetches only Wander's own code again — it re-fetched all 1.1 MB on each deploy, on roaming data in
  // Japan (cost audit, Oct 16 2026). The app's file keeps its index-*.js name, which the deploy checks look for.
  build: {
    rollupOptions: {
      output: {
        // (pdf.js stays out of vendor: fetched only when a PDF is kept for the border, lib/borderCopy.ts. Batch 261: pdf-lib
        // and its fontkit, in a part of their own fetched only when a summary's PDF is asked for. Only the libraries: a
        // module of the app's own named here drags the app code it shares into that part, and the main part then loads it
        // at once)
        manualChunks: (id) => {
          if (/\/node_modules\/(pdf-lib|@pdf-lib|pako)\//.test(id)) return 'summary-pdf';
          return id.includes('/node_modules/') && !id.includes('/node_modules/pdfjs-dist/') ? 'vendor' : undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
