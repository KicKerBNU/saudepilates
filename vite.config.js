import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from "@tailwindcss/vite";
import path from 'node:path';
import fs from 'node:fs';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { compression } from 'vite-plugin-compression2';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const ga4Id = env.VITE_FIREBASE_MEASUREMENT_ID;

  return {
  base: '/',
  plugins: [
    vue(), 
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa/apple-touch-icon.png'],
      manifest: {
        name: 'Saúde Pilates',
        short_name: 'Saúde Pilates',
        description: 'Agenda, alunos e evolução do estúdio de Pilates.',
        theme_color: '#4f46e5',
        background_color: '#f9fafb',
        display: 'standalone',
        start_url: '/',
        lang: 'pt-BR',
        icons: [
          { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/sw\.js$/, /^\/manifest\.webmanifest$/, /^\/workbox-/, /^\/pwa\//],
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin, request }) => sameOrigin && request.destination === 'image',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'local-images', expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 } }
          }
        ]
      }
    }),
    {
      name: 'inject-ga4-gtag',
      transformIndexHtml(html) {
        if (!ga4Id || !/^G-[A-Z0-9]+$/.test(ga4Id)) {
          return html.replace('<!--vite-ga4-head-->', '');
        }
        const snippet = `
    <script async src="https://www.googletagmanager.com/gtag/js?id=${ga4Id}"><\/script>
    <script>gtag('config', '${ga4Id}');<\/script>`;
        return html.replace('<!--vite-ga4-head-->', snippet);
      }
    },
    compression({ algorithm: 'gzip', threshold: 1024 }),
    compression({ algorithm: 'brotliCompress', threshold: 1024 }),
    {
      name: 'generate-spa-html-files',
      apply: 'build',
      enforce: 'post',
      closeBundle() {
        const routeFiles = [
          'pricing.html', 
          'contact.html',
          'guia.html',
          'sistema.html',
          'aplicativo.html',
          'register.html',
          'privacy.html'
        ];
        
        const indexContent = fs.readFileSync('dist/index.html', 'utf-8');
        
        routeFiles.forEach(file => {
          fs.writeFileSync(`dist/${file}`, indexContent);
          console.log(`Created ${file}`);
        });
      }
    },
    viteStaticCopy({
      targets: [
        {
          src: 'public/sitemap.xml',
          dest: '',
          rename: 'sitemap.xml'
        }
      ]
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vue-vendor': ['vue', 'vue-router', 'pinia', '@vueuse/head'],
          'firebase-core': ['firebase/app', 'firebase/auth'],
          'firebase-services': ['firebase/firestore', 'firebase/storage', 'firebase/analytics'],
          'i18n': ['vue-i18n'],
        }
      }
    }
  },
  server: {
    port: 5199,
    strictPort: false,
    open: true,
  },
  preview: {
    port: 4173,
    strictPort: false,
    open: true,
  },
};
});
