/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  // claude.ai のアーティファクト用：相対パスで読み込み、PWA（Service Worker）は入れない
  // GitHub Pages では BASE_PATH=/リポジトリ名/ で作る（https://<user>.github.io/<リポジトリ名>/ に置くため）
  base: mode === 'artifact' ? './' : (process.env.BASE_PATH ?? '/'),
  plugins: [
    react(),
    mode !== 'artifact' && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-180.png'],
      manifest: {
        name: '日記',
        short_name: '日記',
        lang: 'ja',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        background_color: '#fbf6ef',
        theme_color: '#fbf6ef',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    env: { TZ: 'Asia/Tokyo' },
  },
}))
