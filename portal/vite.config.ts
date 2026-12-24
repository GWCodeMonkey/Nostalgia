import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configured for static deployment at https://preview.gadgetwrangler.com/Nostalgia/
export default defineConfig({
  base: '/Nostalgia/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
})
