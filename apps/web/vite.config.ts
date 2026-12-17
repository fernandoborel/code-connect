import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Encaminha as chamadas /api para a API ASP.NET Core (perfil http de launchSettings.json).
    proxy: {
      '/api': { target: 'http://localhost:5251', changeOrigin: true },
      // Imagens dos posts (apps/api/wwwroot/media: seed e uploads).
      '/media': { target: 'http://localhost:5251', changeOrigin: true },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    exclude: ['**/node_modules/**', 'e2e/**'],
    coverage: {
      provider: 'v8',
      include: ['src/components/**'],
      exclude: ['src/components/**/index.ts'],
    },
  },
})
