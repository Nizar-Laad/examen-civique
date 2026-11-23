import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // GitHub Pages sert l'app sous /<nom-du-depot>/ ; en dev on reste à la racine
  base: command === 'build' ? '/examen-civique/' : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: "Examen civique — entraînement",
        short_name: 'Examen civique',
        description:
          "Entraînement à l'examen civique (naturalisation) : examens blancs, révision espacée, score de préparation. Application non officielle.",
        lang: 'fr',
        theme_color: '#1d3a8a',
        background_color: '#f6f7fb',
        display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        // 679 questions × 10 langues embarquées : le bundle principal dépasse
        // les 2 Mio par défaut (≈0,9 Mo gzip sur le réseau). À découper en
        // chunks par langue si la banque grossit encore.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
}))
