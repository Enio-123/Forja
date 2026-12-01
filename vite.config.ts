/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: {
        id: '/Forja/',
        name: 'Forja',
        short_name: 'Forja',
        description: 'Treino funcional personalizado',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0d0907',
        theme_color: '#0d0907',
        lang: 'pt-BR',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        cacheId: 'forja',
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        navigateFallback: null
      }
    })
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] }
});
