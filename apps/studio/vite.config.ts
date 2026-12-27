import solid from '@solidjs/vite-plugin'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [solid()],
  server: { port: 4350, strictPort: true },
  preview: { port: 4351, strictPort: true },
  build: { target: 'es2024' },
})
